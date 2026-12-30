"""Build-time/frozen verification of the narrowly scoped downstream Pillow fix.

Not imported on the normal capture/restore path. Never opens user images.
"""
from __future__ import annotations

import hashlib
import json
from pathlib import Path
import sys

ADVISORY = "GHSA-rr9w-vmjp-9cg9"
UPSTREAM_COMMIT = "f1d7ae17507a9131ee5f7599dd045a6ef4d40e08"
SOURCE_SHA256 = "cdcd1ba258178f7356d74170c9a81ba4eab6a5d55748bc402a5a2a6fe6be3510"
ORIGINAL_C_SHA256 = "ec159e5f604c49120db05879aecb50bf18e69a9ec71e1d765fb2315cfe5712a9"
PATCHED_C_SHA256 = "825a2df30f1c4957cdfa803269040bcbc7d3a2c9bb0ae6af6d997a75bf90078e"
RECEIPT_NAME = "sessionsifu-backport.json"
REVISION = "sessionsifu-imagemath-1"


def sha256(path):
    with Path(path).open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def checked_path(path, root, *, frozen=None, bundle_base=None, system=None):
    """Permit PyInstaller's internal macOS aliases, never an external target."""
    frozen = bool(getattr(sys, "frozen", False)) if frozen is None else frozen
    path, root = Path(path), Path(root).resolve()
    resolved = path.resolve(strict=True)
    if not frozen:
        if path.is_symlink() or resolved.parent != root:
            raise ValueError("Unexpected installed Pillow file path")
    else:
        base = Path(bundle_base or getattr(sys, "_MEIPASS", "")).resolve(strict=True)
        allowed = [base]
        system = sys.platform if system is None else system
        if system == "darwin" and base.name == "Frameworks" and base.parent.name == "Contents":
            # Do not resolve the allowed Resources root: a symlink outside the
            # bundle must not turn its destination into an approved root.
            allowed.append(base.parent / "Resources")
        if resolved.parent.name != "PIL" or not any(resolved.is_relative_to(item) for item in allowed):
            raise ValueError("Pillow file escapes the frozen bundle")
    if not resolved.is_file():
        raise ValueError("Pillow proof/native path is not a regular file")
    return resolved


def check():
    """Check receipt, actual native bytes and upstream corner cases; child only."""
    # A missing fix must fail just this disposable child, without a core dump.
    if sys.platform != "win32":
        import resource
        resource.setrlimit(resource.RLIMIT_CORE, (0, 0))
    import PIL
    from PIL import Image, ImageMath, _imagingmath
    root = Path(PIL.__file__).resolve().parent
    receipt = checked_path(root / RECEIPT_NAME, root)
    if receipt.stat().st_size > 64 * 1024:
        raise ValueError("Invalid Pillow backport receipt")
    proof = json.loads(receipt.read_text(encoding="utf-8"))
    for key, expected in {"advisory": ADVISORY, "upstream_commit": UPSTREAM_COMMIT,
                          "source_sha256": SOURCE_SHA256, "revision": REVISION,
                          "original_c_sha256": ORIGINAL_C_SHA256,
                          "patched_c_sha256": PATCHED_C_SHA256,
                          "upstream_version": "13.0.0"}.items():
        if proof.get(key) != expected:
            raise ValueError(f"Pillow backport identity mismatch: {key}")
    if PIL.__version__ != "13.0.0":
        raise ValueError("Backport must be removed/reviewed for a new Pillow version")
    native = checked_path(_imagingmath.__file__, root)
    actual = sha256(native)
    # PyInstaller performs platform relocation/ad-hoc signing. Its actual bytes
    # are tested here and bound by the delivered file inventory/attestation.
    if not getattr(sys, "frozen", False) and actual != proof["extension_sha256"]:
        raise ValueError("Pillow math extension changed after the verified build")
    for left, right, divided, modulo in [
        (-(2**31), -1, -(2**31), 0), (-(2**31), 1, -(2**31), 0),
        (7, 2, 3, 1), (-7, 2, -3, -1), (7, -2, -3, 1), (7, 0, 0, 0),
    ]:
        a = Image.new("I", (1, 1), left)
        b = Image.new("I", (1, 1), right)
        if ImageMath.lambda_eval(lambda args: args["a"] / args["b"], a=a, b=b).getpixel((0, 0)) != divided:
            raise ValueError("Pillow native integer division regression")
        if ImageMath.lambda_eval(lambda args: args["a"] % args["b"], a=a, b=b).getpixel((0, 0)) != modulo:
            raise ValueError("Pillow native integer modulo regression")
    a = Image.new("F", (1, 1), 7.5)
    b = Image.new("F", (1, 1), 2)
    if ImageMath.lambda_eval(lambda args: args["a"] / args["b"], a=a, b=b).getpixel((0, 0)) != 3.75:
        raise ValueError("Pillow floating point behavior changed")
    return {**proof, "tested_extension_sha256": actual, "native_cases_passed": True,
            "frozen": bool(getattr(sys, "frozen", False))}


if __name__ == "__main__":
    print(json.dumps(check(), sort_keys=True))
