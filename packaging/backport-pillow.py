#!/usr/bin/env python3
"""Rebuild only Pillow 13.0.0's math extension in an explicit build environment.

All codecs/core libraries remain the original hash-locked wheel bytes. The raw
upstream dependency identity remains honest; a downstream receipt records the
exact backport. Never run this against the user's system Python installation.
"""
from __future__ import annotations

import argparse
import csv
import base64
import hashlib
import importlib.metadata as metadata
import importlib.util
import io
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tarfile
import tempfile
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "portable"))
from sessionsifu_portable import pillow_backport as policy

SOURCE_URL = "https://files.pythonhosted.org/packages/ce/a4/9cc30690a394a8305e8be4c9036aa16d0dfddadd09079860b582f562496d/pillow-13.0.0.tar.gz"
OLD = b'''#define DIV_I(type, v1, v2) ((v2) != 0) ? (v1) / (v2) : 0
#define DIV_F(type, v1, v2) ((v2) != 0.0F) ? (v1) / (v2) : 0.0F

#define MOD_I(type, v1, v2) ((v2) != 0) ? (v1) % (v2) : 0
#define MOD_F(type, v1, v2) ((v2) != 0.0F) ? fmod((v1), (v2)) : 0.0F'''
NEW = b'''/* Handle potential overflow of INT32_MIN / -1 */
#define DIV_I(type, v1, v2) \\
    ((v2) == 0) ? 0 : ((v2) == -1 && (v1) == INT32_MIN) ? INT32_MIN : (v1) / (v2)
#define DIV_F(type, v1, v2) ((v2) == 0.0F) ? 0.0F : (v1) / (v2)

#define MOD_I(type, v1, v2) ((v2) == 0 || (v2) == -1) ? 0 : (v1) % (v2)
#define MOD_F(type, v1, v2) ((v2) == 0.0F) ? 0.0F : fmod((v1), (v2))'''


def patched_source(original):
    if hashlib.sha256(original).hexdigest() != policy.ORIGINAL_C_SHA256 or original.count(OLD) != 1:
        raise ValueError("Unexpected upstream math source; refusing a fuzzy backport")
    # stdint defines INT32_MIN portably, including MSVC; no other post-13.0.0
    # optimizations, API changes or native core changes are imported.
    fixed = original.replace(OLD, NEW).replace(b"#include <math.h>", b"#include <stdint.h>\n#include <math.h>")
    if hashlib.sha256(fixed).hexdigest() != policy.PATCHED_C_SHA256:
        raise ValueError("Backport source does not match the reviewed downstream patch")
    return fixed


def build_environment():
    if sys.prefix == sys.base_prefix and not os.environ.get("GITHUB_ACTIONS"):
        raise ValueError("Use an isolated virtual environment; system Python must not be modified")


def bootstrap():
    """Install the exact original wheel and compiler backend from existing locks."""
    build_environment()
    subprocess.run([sys.executable, "-m", "pip", "install", "--require-hashes", "-r",
                    str(ROOT / "packaging/python-build-requirements.lock")], check=True)
    lines = (ROOT / "packaging/requirements.lock").read_text().splitlines(True)
    start = [i for i, line in enumerate(lines) if line.startswith("pillow==13.0.0 ")]
    if len(start) != 1:
        raise ValueError("Expected exactly one pinned upstream Pillow input")
    block = [lines[start[0]]]
    for line in lines[start[0] + 1:]:
        if not line.startswith(" "):
            break
        block.append(line)
    if len(block) < 2:
        raise ValueError("Pillow input is not hash locked")
    with tempfile.TemporaryDirectory(prefix="sessionsifu-pillow-lock-") as directory:
        lock = Path(directory) / "pillow.lock"
        lock.write_text("".join(block))
        subprocess.run([sys.executable, "-m", "pip", "install", "--no-deps", "--require-hashes",
                        "-r", str(lock)], check=True)


def extract_sources(archive, target):
    if policy.sha256(archive) != policy.SOURCE_SHA256:
        raise ValueError("Upstream Pillow archive SHA-256 mismatch")
    selected = {"src/_imagingmath.c", "src/libImaging/Imaging.h", "src/libImaging/ImPlatform.h",
                "src/libImaging/Mode.h", "src/libImaging/Arrow.h", "src/libImaging/ImagingUtils.h"}
    with tarfile.open(archive, "r:gz") as source:
        for name in sorted(selected):
            entry = source.getmember("pillow-13.0.0/" + name)
            if not entry.isfile() or entry.size > 1024 * 1024:
                raise ValueError("Unsafe upstream source member")
            content = source.extractfile(entry).read()
            path = target / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(patched_source(content) if name.endswith(".c") else content)


def verify():
    env = dict(os.environ, PYTHONPATH=str(ROOT / "portable"), PYTHONDONTWRITEBYTECODE="1")
    result = subprocess.run([sys.executable, "-m", "sessionsifu_portable.pillow_backport"],
                            env=env, capture_output=True, text=True, timeout=20)
    if result.returncode:
        raise RuntimeError(f"Pillow backport native verification failed ({result.returncode}): {result.stderr[-2000:]}")
    return json.loads(result.stdout)


def apply(archive, prefix):
    build_environment()
    import PIL
    if PIL.__version__ != "13.0.0" or metadata.version("Pillow") != "13.0.0":
        raise ValueError("This backport applies only to unmodified upstream Pillow 13.0.0")
    native = Path(importlib.util.find_spec("PIL._imagingmath").origin).resolve()
    root = Path(PIL.__file__).resolve().parent
    if native.parent != root or not root.is_relative_to(Path(prefix).resolve()):
        raise ValueError("Pillow is outside the explicitly selected build environment")
    receipt = root / policy.RECEIPT_NAME
    if receipt.exists():
        return verify()  # Idempotent only when the old receipt still verifies.
    dist = metadata.distribution("Pillow")
    files = [Path(dist.locate_file(item)).resolve() for item in dist.files
             if "__pycache__" not in item.parts and item.name != "RECORD"]
    before = {path: policy.sha256(path) for path in files if path.is_file()}
    original = native.read_bytes()
    record = next(Path(dist.locate_file(item)) for item in dist.files if item.name == "RECORD")
    old_record = record.read_bytes()
    with tempfile.TemporaryDirectory(prefix="sessionsifu-pillow-build-") as directory:
        work = Path(directory)
        if archive is None:
            archive = work / "upstream.tar.gz"
            with urllib.request.urlopen(SOURCE_URL, timeout=30) as source, archive.open("wb") as output:
                if source.geturl() != SOURCE_URL:
                    raise ValueError("Unexpected Pillow source redirect")
                count = 0
                while block := source.read(1024 * 1024):
                    count += len(block)
                    if count > 64 * 1024 * 1024:
                        raise ValueError("Oversized Pillow source")
                    output.write(block)
        extract_sources(archive, work)
        setup = work / "setup.py"
        setup.write_text('from setuptools import setup, Extension\n'
                         'setup(name="sessionsifu-pillow-native-backport", version="1", '
                         'ext_modules=[Extension("PIL._imagingmath", ["src/_imagingmath.c"], '
                         'define_macros=[("HAVE_PROTOTYPES", "1"), ("STDC_HEADERS", "1")])])\n')
        subprocess.run([sys.executable, str(setup), "build_ext", "--build-lib", str(work / "built")],
                       cwd=work, check=True, timeout=120)
        built = work / "built" / "PIL" / native.name
        if not built.is_file():
            raise ValueError("Compiler did not produce the expected native extension")
        proof = {"revision": policy.REVISION, "advisory": policy.ADVISORY,
                 "upstream_commit": policy.UPSTREAM_COMMIT, "upstream_version": "13.0.0",
                 "source_sha256": policy.SOURCE_SHA256, "original_c_sha256": policy.ORIGINAL_C_SHA256,
                 "patched_c_sha256": policy.sha256(work / "src/_imagingmath.c"),
                 "extension_sha256": policy.sha256(built), "unchanged_files": len(before) - 1}
        try:
            shutil.copyfile(built, native)
            receipt.write_text(json.dumps(proof, indent=2, sort_keys=True) + "\n")
            if any(policy.sha256(path) != digest for path, digest in before.items() if path != native):
                raise ValueError("A Pillow codec/core file unexpectedly changed")
            verified = verify()
            rows = list(csv.reader(io.StringIO(old_record.decode())))
            changes = {native.relative_to(root.parent).as_posix(): native,
                       receipt.relative_to(root.parent).as_posix(): receipt}
            rows = [row for row in rows if row[0] not in changes]
            for name, path in changes.items():
                encoded = base64.urlsafe_b64encode(hashlib.sha256(path.read_bytes()).digest()).decode().rstrip("=")
                rows.append([name, "sha256=" + encoded, str(path.stat().st_size)])
            with record.open("w", newline="", encoding="utf-8") as output:
                csv.writer(output).writerows(rows)
            return verified
        except BaseException:
            native.write_bytes(original)
            record.write_bytes(old_record)
            receipt.unlink(missing_ok=True)
            raise


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apply", action="store_true")
    parser.add_argument("--bootstrap", action="store_true")
    parser.add_argument("--source-archive", type=Path)
    parser.add_argument("--prefix", type=Path, default=Path(sys.prefix))
    args = parser.parse_args()
    if args.bootstrap:
        bootstrap()
    print(json.dumps(apply(args.source_archive, args.prefix) if args.apply else verify(), sort_keys=True))
