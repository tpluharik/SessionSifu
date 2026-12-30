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

## Validation and publication

The real restore and indicator methods are exercised with synthetic apps,
windows, settings and timers. Existing recovery, LibreOffice, compositor,
geometry, shutdown, security and package gates remain required.

The full local Debian build/package suite passed, including restore/indicator,
LibreOffice recovery, compositor, geometry, shutdown, security, documentation,
portable backend and signed-metadata/package regressions. The initial sandboxed
run could not bind the private test D-Bus socket; the permitted test-only rerun
passed without using the host session bus or running a desktop restore.

Implementation/source version 3.5.38 was committed and pushed to `main` as
`1fd83004456400bfe72112eaad01de7f0fc2da34` on 30 December 2026.

**Initial preflight was blocked, not published.** The
[main preflight](https://github.com/tpluharik/SessionSifu/actions/runs/52735415539)
passed Linux and Windows portable tests but failed the Linux and Windows
dependency-audit jobs. The uploaded Linux report identifies the existing
Pillow 13.0.0 pin and
[GHSA-rr9w-vmjp-9cg9 / CVE-2026-137940](https://github.com/advisories/GHSA-rr9w-vmjp-9cg9).
The advisory was published on 22 December and lists affected versions through
13.0.0 with no patched version. Other platform jobs were still queued when this
blocker was recorded; no complete CI success is claimed.

No tag, GitHub release or signed 3.5.38 update was created. The existing stable
release/feed remains 3.5.37. No dependency audit suppression, package downgrade,
custom dependency build or security-gate waiver was introduced. Resolving this
separate dependency blocker prompted explicit approval of a custom backport.

## Approved downstream remediation, pending matrix validation

The upstream repository identifies 13.1.0 as fixed, but no such package was on
PyPI on 30 December. The approved [downstream backport](PILLOW_BACKPORT.md)
rebuilds only the affected math extension from hash-verified 13.0.0 source and
the merged upstream correction. Local native tests pass; all 139 other installed
wheel files remained byte-identical. The full local Debian/regression suite
also passes with the new fault-injection/policy tests.

Strict release and runtime dependency audits retain the raw Pillow finding.
Separate hash-bound reviews report that one exact finding as fixed downstream
only after native verification; both local audits passed with zero unresolved
findings. This is not a claim that upstream 13.0.0 has zero advisories. All other
findings/tool errors, and absent/changed native proof, remain release-blocking.
The matrix and frozen bundle checks must pass before any tag/signing/publication.

The first backport preflight confirmed the native fix but exposed 30 advisories
in the auditor's existing filelock 4.2.9 dependency. Only that isolated audit-tool
input/lock was upgraded to hash-verified stable 4.7.0; the shipping runtime locks
were not changed. Its original strict audit remains mandatory and unsuppressed.

Signed feed metadata must eventually be derived from exact attested tag
artifacts, not the successful local rebuild. Artifact/signature/public-download
verification remains outstanding because no tag artifacts have been published.

No live desktop restore, Shell restart, forced logout, local installation,
recovery-data migration or user-data mutation is part of this release procedure.
Native latency and long-term multi-monitor stability require operator-controlled
testing. Existing external signing/store prerequisites remain unchanged.
