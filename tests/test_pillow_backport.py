"""Fail-closed downstream policy tests; native cases run only on request in CI.

No desktop, image archive, process-group signal or installed system modification.
"""
import copy
import hashlib
import importlib.util
import json
from pathlib import Path
import sys
import tempfile
import os
import types
import unittest
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("downstream_audit", ROOT / "packaging/audit-release.py")
audit = importlib.util.module_from_spec(spec)
spec.loader.exec_module(audit)
builder = audit.builder
policy = builder.policy
NATIVE = "--native" in sys.argv
if NATIVE:
    sys.argv.remove("--native")


def proof():
    return {"revision": policy.REVISION, "advisory": policy.ADVISORY,
            "upstream_commit": policy.UPSTREAM_COMMIT, "source_sha256": policy.SOURCE_SHA256,
            "patched_c_sha256": policy.PATCHED_C_SHA256, "native_cases_passed": True,
            "extension_sha256": "a" * 64, "tested_extension_sha256": "a" * 64, "frozen": False}


def report():
    return {"dependencies": [{"name": "pillow", "version": "13.0.0", "vulns": [
        {"id": policy.ADVISORY, "aliases": ["CVE-2026-137940"]}]}]}


class DownstreamBackportTests(unittest.TestCase):
    def test_patch_rejects_source_drift_and_archive_tampering(self):
        with self.assertRaises(ValueError):
            builder.patched_source(b"different source")
        with tempfile.TemporaryDirectory() as directory:
            bad = Path(directory) / "bad.tar.gz"
            bad.write_bytes(b"not the pinned archive")
            with self.assertRaises(ValueError):
                builder.extract_sources(bad, Path(directory) / "unpack")
            self.assertFalse((Path(directory) / "unpack").exists())

    def test_patch_has_only_reviewed_macros_and_standard_header(self):
        original = b"/* synthetic */\n#include <math.h>\n" + builder.OLD
        expected = b"/* synthetic */\n#include <stdint.h>\n#include <math.h>\n" + builder.NEW
        with mock.patch.object(policy, "ORIGINAL_C_SHA256", hashlib.sha256(original).hexdigest()), mock.patch.object(
                policy, "PATCHED_C_SHA256", hashlib.sha256(expected).hexdigest()):
            self.assertEqual(builder.patched_source(original), expected)
            with self.assertRaises(ValueError):
                builder.patched_source(original + b"drift")

    def test_system_python_is_never_an_install_target(self):
        with mock.patch.object(builder.sys, "prefix", "/system"), mock.patch.object(
                builder.sys, "base_prefix", "/system"), mock.patch.dict(builder.os.environ, {}, clear=True):
            with self.assertRaises(ValueError):
                builder.build_environment()

    @unittest.skipIf(os.name == "nt", "Synthetic symlink layout is macOS-specific")
    def test_frozen_macos_internal_resource_aliases_and_escape_rejection(self):
        with tempfile.TemporaryDirectory() as directory:
            contents = Path(directory) / "App.app/Contents"
            base = contents / "Frameworks"
            root = base / "PIL"
            resources = contents / "Resources/PIL"
            root.mkdir(parents=True)
            resources.mkdir(parents=True)
            receipt = resources / policy.RECEIPT_NAME
            receipt.write_text("synthetic receipt")
            link = root / policy.RECEIPT_NAME
            link.symlink_to(receipt)
            self.assertEqual(policy.checked_path(link, root, frozen=True, bundle_base=base, system="darwin"), receipt.resolve())
            with self.assertRaises(ValueError):
                policy.checked_path(link, root, frozen=False)
            outside = Path(directory) / "outside/PIL"
            outside.mkdir(parents=True)
            (outside / "receipt.json").write_text("not in bundle")
            link.unlink()
            link.symlink_to(outside / "receipt.json")
            with self.assertRaises(ValueError):
                policy.checked_path(link, root, frozen=True, bundle_base=base, system="darwin")
            with self.assertRaises(ValueError):
                policy.checked_path(root, root, frozen=True, bundle_base=base, system="darwin")

    def test_only_exact_known_finding_and_verified_bytes_are_fixed(self):
        self.assertEqual(audit.adjudicate(report(), proof())[0]["status"], "fixed-downstream")
        for key in proof():
            bad = proof()
            bad[key] = "wrong"
            with self.assertRaises(ValueError, msg=key):
                audit.adjudicate(report(), bad)
        for package, version, advisory in [("other", "13.0.0", policy.ADVISORY),
                                           ("pillow", "12.0.0", policy.ADVISORY),
                                           ("pillow", "13.0.0", "GHSA-new-unreviewed")]:
            raw = report()
            raw["dependencies"][0].update(name=package, version=version)
            raw["dependencies"][0]["vulns"] = [{"id": advisory}]
            with self.assertRaises(ValueError):
                audit.adjudicate(raw, proof())
        raw = report()
        raw["dependencies"].append({"name": "other", "version": "1", "vulns": [{"id": "new"}]})
        with self.assertRaises(ValueError):
            audit.adjudicate(raw, proof())
        for raw in [{}, {"dependencies": []}, {"dependencies": [{"name": "pillow", "version": "13.0.0", "skip_reason": "offline"}]}]:
            with self.assertRaises(ValueError):
                audit.adjudicate(raw, proof())

    def test_raw_findings_retained_and_tool_errors_are_not_waived(self):
        for code in (0, 1, 2):
            with tempfile.TemporaryDirectory() as directory:
                output = Path(directory) / "dependency-audit.json"
                lock = Path(directory) / "fixture.lock"
                lock.write_text("pillow==13.0.0 \\\n    --hash=sha256:synthetic\n")
                raw = report()
                if code == 0:
                    raw["dependencies"][0]["vulns"] = []
                def run(command, **_kwargs):
                    self.assertIn("--strict", command)
                    self.assertIn("--require-hashes", command)
                    self.assertNotIn("--ignore-vuln", command)
                    output.write_text(json.dumps(raw))
                    return types.SimpleNamespace(returncode=code)
                with mock.patch.object(builder, "verify", return_value=proof()), mock.patch.object(
                        audit.subprocess, "run", side_effect=run), mock.patch.object(sys, "argv", [
                            "audit", "--requirements", str(lock), "--output", str(output)]):
                    if code == 2:
                        with self.assertRaises(RuntimeError): audit.main()
                    else:
                        audit.main()
                        self.assertEqual(json.loads(output.read_text()), raw)
                        review = json.loads(output.with_name("dependency-audit-review.json").read_text())
                        self.assertEqual(review["raw_audit_sha256"], hashlib.sha256(output.read_bytes()).hexdigest())
                        self.assertEqual(len(review["downstream_fixed"]), code)
                        self.assertEqual(review["unresolved"], [])

    def test_partial_duplicate_or_unpinned_audits_cannot_pass(self):
        with tempfile.TemporaryDirectory() as directory:
            lock = Path(directory) / "fixture.lock"
            lock.write_text('pillow==13.0.0\nother==1\nabsent==1; python_version < "1"\n')
            raw = report()
            with self.assertRaises(ValueError): audit.validate_coverage(raw, lock)
            raw["dependencies"].append({"name": "other", "version": "1", "vulns": []})
            audit.validate_coverage(raw, lock)
            raw["dependencies"].append(copy.deepcopy(raw["dependencies"][0]))
            with self.assertRaises(ValueError): audit.validate_coverage(raw, lock)
            lock.write_text("pillow>=13\n")
            with self.assertRaises(ValueError): audit.validate_coverage(report(), lock)

    def test_failed_native_check_rolls_back_only_build_environment(self):
        with tempfile.TemporaryDirectory() as directory:
            prefix = Path(directory)
            root = prefix / "PIL"
            root.mkdir()
            native = root / "_imagingmath.test.so"
            native.write_bytes(b"original native")
            image = root / "Image.py"
            image.write_bytes(b"unchanged codec")
            record = prefix / "Pillow.dist-info/RECORD"
            record.parent.mkdir()
            record.write_bytes(b"PIL/_imagingmath.test.so,,\nPIL/Image.py,,\nPillow.dist-info/RECORD,,\n")
            original_record = record.read_bytes()
            dist = types.SimpleNamespace(files=[p.relative_to(prefix) for p in (native, image, record)],
                                         locate_file=lambda name: prefix / name)
            def extract(_archive, work):
                (work / "src").mkdir()
                (work / "src/_imagingmath.c").write_bytes(b"synthetic native source")
            def compile_fake(command, **_kwargs):
                built = Path(command[-1]) / "PIL" / native.name
                built.parent.mkdir(parents=True)
                built.write_bytes(b"new native")
            fake_pil = types.SimpleNamespace(__version__="13.0.0", __file__=str(root / "__init__.py"))
            with mock.patch.dict(sys.modules, {"PIL": fake_pil}), mock.patch.object(builder, "build_environment"), \
                    mock.patch.object(builder.metadata, "version", return_value="13.0.0"), \
                    mock.patch.object(builder.metadata, "distribution", return_value=dist), \
                    mock.patch.object(builder.importlib.util, "find_spec", return_value=types.SimpleNamespace(origin=str(native))), \
                    mock.patch.object(builder, "extract_sources", side_effect=extract), \
                    mock.patch.object(builder.subprocess, "run", side_effect=compile_fake), \
                    mock.patch.object(builder, "verify", side_effect=RuntimeError("native check failed")):
                with self.assertRaises(RuntimeError): builder.apply(prefix / "fake.tar.gz", prefix)
            self.assertEqual(native.read_bytes(), b"original native")
            self.assertEqual(image.read_bytes(), b"unchanged codec")
            self.assertEqual(record.read_bytes(), original_record)
            self.assertFalse((root / policy.RECEIPT_NAME).exists())

    def test_every_bundle_and_snap_applies_backport_and_tests_frozen_bytes(self):
        workflow = (ROOT / ".github/workflows/release.yml").read_text()
        self.assertEqual(workflow.count("run: python packaging/backport-pillow.py --apply"), 3)
        self.assertIn("--bootstrap --apply", workflow)
        self.assertIn("--pillow-backport-smoke-test", (ROOT / "packaging/build-portable.py").read_text())
        self.assertIn("backport-pillow.py\" --bootstrap --apply --prefix", (ROOT / "snap/snapcraft.yaml").read_text())

    @unittest.skipUnless(NATIVE, "Native check requires an explicitly patched isolated environment")
    def test_actual_compiled_extension_matches_receipt_and_upstream_cases(self):
        result = builder.verify()
        self.assertTrue(result["native_cases_passed"])
        self.assertEqual(result["tested_extension_sha256"], result["extension_sha256"])


if __name__ == "__main__":
    unittest.main()
