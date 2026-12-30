# SessionSifu 3.5.38 verification

Scope: separate GNOME restore startup from window placement without reducing
existing launch, settle or native-operation safety delays. Extension revision: 72.
Portable backend scheduling and recovery formats are unchanged.

## Safety and evidence boundary

- Issue application/document requests in the existing paced queue, without a
  per-entry readiness wait. Then arrange ready windows through the shared native
  queue. First-frame/shown/title and reused-app paths cannot bypass startup.
- Preserve the eight-second actual-launch floor, larger configured intervals,
  window settling, lifetime/monitor/shutdown guards and durable checkpoints.
- Use independent bounded readiness/layout retries. Slow or disposed apps do not
  block ready apps. An initial ready backlog does not consume later entries'
  layout retry budgets before their first attempt.
- Keep launch acceptance distinct from placement completion, including legacy
  argv records. Preserve LibreOffice ownership/request deduplication, historical
  archives, unchanged-byte retirement and interrupted-run protections.
- Keep restore activity and exclusive ownership until both phases finish; cancel
  waits and invalidate late callback mappings on cancellation/completion/expiry.

The virtual-time regression starts a slow app at 0 seconds, starts another app
at 8 seconds, places the ready app at 9 seconds and retains the slow record at
30 seconds. This is a scheduling test, not a native desktop benchmark or proof
that the previously reported GNOME freeze has been eliminated.

## Validation and published source

The real restore and indicator methods are exercised with synthetic apps,
windows, settings and timers. Existing recovery, LibreOffice, compositor,
geometry, shutdown, security and package gates remain required.

The full local Debian build/package suite passed, including restore/indicator,
LibreOffice recovery, compositor, geometry, shutdown, security, documentation,
portable backend and signed-metadata/package regressions. The initial sandboxed
run could not bind the private test D-Bus socket; the permitted test-only rerun
passed without using the host session bus or running a desktop restore.

The launch-first implementation was committed as
`1fd83004456400bfe72112eaad01de7f0fc2da34`. The final reviewed release source,
including the approved dependency remediation and its regressions, is
`9cf59efd568f1ede8eb72cf9042645159c826058`.

- [Final main preflight](https://github.com/tpluharik/SessionSifu/actions/runs/52746352042):
  passed platform tests, dependency audits, frozen-bundle and package gates.
- [Authoritative tag workflow](https://github.com/tpluharik/SessionSifu/actions/runs/52749273973):
  passed on attempt 2, using the same reviewed source and tag `v3.5.38`.
  The first attempt could not acquire the macOS runners and encountered a slow
  Ubuntu archive mirror before cancellation. Only failed/cancelled jobs were
  retried; no source changes or security-gate waivers were used.
- [GitHub release](https://github.com/tpluharik/SessionSifu/releases/tag/v3.5.38):
  published 30 December 2026 at 12:56:02 UTC, public, non-prerelease and immutable.
  The tag was not rewritten. Later main-branch commits publish only the exact
  package mirror, signed indexes and verification documentation.

## Approved downstream dependency remediation

The initial preflight was blocked by the existing Pillow 13.0.0 pin and
[GHSA-rr9w-vmjp-9cg9 / CVE-2026-137940](https://github.com/advisories/GHSA-rr9w-vmjp-9cg9).
No release or signed update was created while that blocker remained unresolved.
The upstream repository identifies 13.1.0 as fixed, but no such package was on
PyPI on 30 December. Explicit approval preceded the
[narrow downstream backport](PILLOW_BACKPORT.md).

The backport rebuilds only the affected math extension from hash-verified 13.0.0
source and the merged upstream correction. Native corner-case tests and finished
bundle checks pass. All 139 other installed wheel files remained byte-identical
in the local before/after check. Delivered Linux and both macOS bundles have
matching native-proof JSON and SPDX inventory bindings; finished native bytes
were checked after freezing/signing, not inferred from the source build.

Both final main and tag audit artifact sets were independently reviewed: each
contains 13 raw reports and 5 separate hash-bound reviews. Raw reports retain the
known Pillow finding. Reviews accept only that exact downstream-fixed finding
after native verification and report zero unresolved findings. This is not a
claim that upstream 13.0.0 or every raw report has zero advisories. Unrelated
findings, auditor errors, incomplete lock coverage and missing/changed native
proof remain release-blocking; no advisory-ignore flag or fake version is used.

The first backport preflight also exposed 30 advisories in the auditor's existing
filelock 4.2.9 dependency. Only that isolated audit-tool input/lock was upgraded
to hash-verified stable 4.7.0; application runtime locks were unchanged. The
auditor's own strict dependency audit passed without suppression.

## Delivered artifact and provenance verification

All 16 public release assets were downloaded again. The 15 checksum entries
match their downloaded files, and all 13 provenance entries bind the expected
source revision. All 54 tracked GNOME JavaScript/metadata files in the Debian
package, plus its launcher, match the tagged source bytes. Extension metadata is
revision 72, version-name 3.5.38. Native proof and SPDX hashes match the delivered
Linux x64, macOS arm64 and macOS x64 math extensions.

GitHub attestations for the Debian package and checksum list were verified with
repository, release-workflow, source revision/tag and hosted-runner policy. A
strict verification also pins signer revision and OIDC issuer
`https://token.actions.githubusercontent.com`. All 16 attested subject hashes
match the actual downloaded assets.

- Native package: `sessionsifu_3.5.38_all.deb`, 3,848,984 bytes,
  SHA-256 `a8abfa10be28e961d73876c14d9aa7bc384d6b23786b8869a9796b5cf314e887`.
- Linux portable archive: 105,393,569 bytes,
  SHA-256 `71e671ce45d8b0149d03205dc884799462f66ba6381f4e3849237090351c5fd7`.
- Checksum list: SHA-256
  `14447cd1f380b5407c977bc6dd98dbbe8993998761f9b57532d9f95db3c33d70`.

## Signed update publication and production-client checks

The exact attested Debian bytes, not a local rebuild, were mirrored in commit
`74f35c8af72ad89f19e840bbe87caeda8ce01fac`. The public commit-pinned mirror was
downloaded and compared byte-for-byte before signing.

Commit `71b75c27733b8d115d40bee9e185b980c0d7dd4a` publishes all three indexes and
their detached signatures together: `latest.json`, `stable-v2.json` and
`portable-stable.json`. They were signed only after their version, routes,
lifetime, sizes and artifact hashes were reviewed. Native indexes preserve
minimum versions 2.5.0 and 3.5.35 respectively, using the commit-pinned mirror.
The portable index binds all 16 public assets to the tagged source.

All indexes were issued `2026-12-30T12:58:51Z` and expire
`2027-02-13T12:58:51Z`. The existing signing key and embedded public key were
unchanged. No key-custody redesign, encryption or isolation improvement is
claimed by this release.

After the push, all three production `main` index/signature pairs were downloaded,
compared to the exact signed local bytes and verified with the embedded Ed25519
public key. Actual production native updater code from tags 3.5.34, 3.5.35,
3.5.36 and 3.5.37 accepted the public metadata and downloaded the new package;
its hash, size and Debian version matched. The portable updater, with prior
installed identity 3.5.37, also accepted the public metadata and downloaded the
105,393,569-byte Linux archive with the expected hash. Normal trust rules,
production URLs, validity checks and transport timeouts were not bypassed.
Only temporary download/cache destinations were used; nothing was installed.

## External channels, activation and remaining limits

- The [tag Snap workflow](https://github.com/tpluharik/SessionSifu/actions/runs/52749273915)
  built the package successfully but failed Store publication with
  “Candid credentials are no longer valid.” Store credential renewal requires
  the owner; Snap publication is not claimed. A separately downloaded successful
  Snap build was inspected for its native backport receipt/hash without installing it.
- Windows tests and unsigned build checks passed. Production Windows/Chocolatey
  artifacts remain deliberately withheld because SignPath is not provisioned;
  no public Windows archive is claimed. macOS remains ad-hoc signed/not notarized.
- Native Debian uses distribution-maintained Pillow, not a replacement system
  library. Pip-only source installation does not automatically apply the portable
  backport. The backport remains a downstream maintenance obligation until a
  verified upstream release can replace it.

Save work and log out/in normally to load the updated GNOME integration on
Wayland. Publication did not perform a live desktop restore, Shell restart,
forced logout, local installation, recovery-data migration or user-data mutation.
Native restore latency and long-term multi-monitor stability still require
operator-controlled testing. The synthetic timing and regression results do not
prove the cause of the earlier freeze or guarantee against GNOME/driver hangs.
