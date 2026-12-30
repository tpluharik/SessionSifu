# Pillow ImageMath downstream fix

SessionSifu 3.5.38's portable/Snap build path backports the integer divide/modulo
overflow correction from Pillow commit
[`f1d7ae17507a9131ee5f7599dd045a6ef4d40e08`](https://github.com/python-pillow/Pillow/commit/f1d7ae17507a9131ee5f7599dd045a6ef4d40e08)
for [GHSA-rr9w-vmjp-9cg9](https://github.com/python-pillow/Pillow/security/advisories/GHSA-rr9w-vmjp-9cg9).
On 30 December, upstream identified 13.1.0 as fixed but it was still unreleased.
No development snapshot, invented upstream version or unreviewed full upgrade is
substituted for the exact hash-locked Pillow 13.0.0 wheel.

## Scope and reproducibility

`packaging/backport-pillow.py` downloads the exact 13.0.0 source archive (SHA-256
`cdcd1ba258178f7356d74170c9a81ba4eab6a5d55748bc402a5a2a6fe6be3510`).
It checks the original C source hash, applies only the four upstream math macros
and the standard integer header, and checks the resulting source hash
`825a2df30f1c4957cdfa803269040bcbc7d3a2c9bb0ae6af6d997a75bf90078e`.
It uses the original version's headers, not later main-branch ABI/optimizations.

Only `PIL._imagingmath` is rebuilt for the build interpreter/architecture. Every
other file in the installed Pillow wheel is hashed before/after; codec and core
libraries must stay byte-identical. A receipt records source/fix/native hashes
and downstream revision `sessionsifu-imagemath-1`. Installed `RECORD` hashes are
updated honestly; the upstream dependency version remains 13.0.0. Failed checks
restore the original extension/metadata and remove the incomplete receipt.

This runs in disposable CI/build environments, never against the user's system
Python. Developers using a virtual environment can run:

```sh
python packaging/backport-pillow.py --bootstrap --apply
python tests/test_pillow_backport.py --native
```

Installing the portable source with pip alone does not apply the backport. The
frozen bundle builder refuses a missing or changed receipt. Snap's build hook
also applies/verifies it. The architecture-independent GNOME Debian package
continues to use distribution-maintained Pillow; this procedure does not modify
system packages or claim to patch that dependency. SessionSifu's existing
screenshot format restrictions and isolated decoding remain unchanged.

## Audit policy: fixed downstream, not hidden

The strict upstream dependency audit still reports Pillow 13.0.0. Raw reports are
retained unmodified. `packaging/audit-release.py` recognizes only this exact
package/version/advisory, and only after checking the actual native extension's
hash-bound receipt and running upstream overflow cases in a disposable child.
It writes a separate review with `fixed-downstream` status and a hash of the raw
report. Missing proof, drift, skipped dependencies, tool errors, unknown findings
or mismatched native bytes block release. The raw report must cover every
applicable exact input pin once; incomplete or duplicated coverage fails closed.
Auditor/build-backend locks retain
their unmodified strict audit commands. No blanket ignore flag is used.

The original raw finding is not described as zero advisories. Successful policy
validation means zero **unresolved** findings with explicit downstream evidence.
The native cases disable core dumps and never execute in the desktop process.

## Delivery checks and limits

Each finished bundle runs the native cases again. PyInstaller relocation/macOS
ad-hoc signing can change native bytes: the frozen result records the actual
extension digest, and the delivered SPDX inventory/hosted-build attestation bind
those final bytes. The build-input receipt is retained, not falsely relabeled as
a post-signing digest. Per-platform proof JSON is published with bundle assets.
The verifier accepts macOS's internal Frameworks/Resources aliases only when the
resolved file remains inside the bundle; external symlink targets remain invalid.

Verification is outside normal capture/restore paths: there is no per-frame
hashing, runtime wrapper, global math monkeypatch or scheduling change. Unchanged
codec bytes and passing synthetic cases do not prove all real-desktop behavior
or long-term stability. Windows service signing, Apple notarization and Snap
credentials remain separate prerequisites.

When a fixed official Pillow release is available, review its compatibility and
regenerate the locks, remove this backport/policy, rerun the matrix and publish
normally. The backport intentionally refuses any new upstream version so it
cannot silently persist across upgrades. Record publication evidence in the
[3.5.38 verification report](RELEASE_3.5.38_VERIFICATION.md).
