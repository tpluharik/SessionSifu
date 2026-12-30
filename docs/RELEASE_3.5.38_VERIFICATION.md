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

Publication is pending CI and authoritative artifact verification. Signed feed
metadata must be derived from the exact attested tag artifacts, not a local
rebuild. This record will be completed after public download verification.

No live desktop restore, Shell restart, forced logout, local installation,
recovery-data migration or user-data mutation is part of this release procedure.
Native latency and long-term multi-monitor stability require operator-controlled
testing. Existing external signing/store prerequisites remain unchanged.
