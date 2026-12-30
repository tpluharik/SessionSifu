#!/usr/bin/env python3
"""Retain raw strict audit findings; accept only a proven downstream native fix.

No --ignore-vuln or blanket suppression. An unavailable auditor, skipped input,
new vulnerability, wrong package/version, missing/changed receipt or failing
native regression remains release-blocking. Auditor/build-tool locks do not use
this policy and retain their original unmodified strict audit commands.
"""
from __future__ import annotations

import argparse
import hashlib
import importlib.util
import json
from pathlib import Path
import subprocess
import sys
from packaging.requirements import Requirement
from packaging.utils import canonicalize_name

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("pillow_backport_builder", ROOT / "packaging/backport-pillow.py")
builder = importlib.util.module_from_spec(spec)
spec.loader.exec_module(builder)


def validate_coverage(report, requirements):
    """A partial/duplicated audit may not hide behind the one known finding."""
    expected = set()
    for line in requirements.read_text().splitlines():
        if not line or line.startswith((" ", "#")):
            continue
        requirement = Requirement(line.removesuffix("\\").strip())
        pins = list(requirement.specifier)
        if len(pins) != 1 or pins[0].operator != "==":
            raise ValueError("Every audit input must have one exact version pin")
        if not requirement.marker or requirement.marker.evaluate():
            expected.add((canonicalize_name(requirement.name), pins[0].version))
    actual = [(canonicalize_name(item["name"]), item.get("version")) for item in report["dependencies"]]
    if not expected or len(actual) != len(set(actual)) or set(actual) != expected:
        raise ValueError("Raw audit does not cover every applicable locked dependency exactly once")


def adjudicate(report, proof):
    if not isinstance(report, dict) or not isinstance(report.get("dependencies"), list):
        raise ValueError("Malformed raw dependency audit")
    fixed = []
    pillows = [item for item in report["dependencies"] if item.get("name", "").lower() == "pillow"]
    if len(pillows) != 1 or pillows[0].get("version") != "13.0.0":
        raise ValueError("Pinned Pillow input missing from strict audit")
    for dependency in report["dependencies"]:
        if dependency.get("skip_reason") or dependency.get("skipped_reason"):
            raise ValueError("An audit dependency was skipped")
        for vulnerability in dependency.get("vulns", []):
            identity = {vulnerability["id"], *vulnerability.get("aliases", [])}
            if dependency["name"].lower() != "pillow" or dependency["version"] != "13.0.0" or not identity.intersection(
                {builder.policy.ADVISORY, "CVE-2026-137940"}):
                raise ValueError(f"Unresolved vulnerability: {dependency['name']} {vulnerability['id']}")
            for key, expected in {"revision": builder.policy.REVISION,
                                  "advisory": builder.policy.ADVISORY,
                                  "upstream_commit": builder.policy.UPSTREAM_COMMIT,
                                  "source_sha256": builder.policy.SOURCE_SHA256,
                                  "patched_c_sha256": builder.policy.PATCHED_C_SHA256,
                                  "native_cases_passed": True, "frozen": False}.items():
                if proof.get(key) != expected:
                    raise ValueError("Downstream fix proof missing or invalid")
            if proof.get("tested_extension_sha256") != proof.get("extension_sha256"):
                raise ValueError("Tested native bytes do not match the downstream build")
            fixed.append({"package": "pillow", "version": "13.0.0", "id": vulnerability["id"],
                          "status": "fixed-downstream", "revision": builder.policy.REVISION})
    return fixed


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--requirements", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    # Verify actual installed bytes even if an advisory feed temporarily omits
    # the finding. Never infer a fix merely from the original version string.
    proof = builder.verify()
    args.output.unlink(missing_ok=True)
    result = subprocess.run([sys.executable, "-m", "pip_audit", "-r", str(args.requirements),
        "--disable-pip", "--require-hashes", "--strict", "--desc", "off", "--format", "json",
        "--output", str(args.output)], check=False)
    if result.returncode not in {0, 1}:
        raise RuntimeError("Strict dependency auditor failed")
    raw = args.output.read_bytes()
    report = json.loads(raw)
    validate_coverage(report, args.requirements)
    fixed = adjudicate(report, proof)
    if result.returncode == 0 and fixed:
        raise RuntimeError("Raw audit findings disagree with auditor exit status")
    if result.returncode == 1 and not fixed:
        raise RuntimeError("Audit failed without a proven downstream-fixed finding")
    review = {"schema": 1, "raw_audit_sha256": hashlib.sha256(raw).hexdigest(),
              "downstream_fixed": fixed, "native_proof": proof, "unresolved": []}
    args.output.with_name(args.output.stem + "-review.json").write_text(json.dumps(review, indent=2) + "\n")
    print(f"Strict audit: {len(fixed)} proven downstream-fixed finding(s); zero unresolved findings")


if __name__ == "__main__":
    main()
