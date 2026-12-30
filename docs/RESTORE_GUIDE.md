# Session restoration workflow

This guide describes the restoration behavior shipped in SessionSifu 3.5.38.

### Launch first, arrange afterward (GNOME, 3.5.38)

Named and previous-desktop restores first issue paced application/document
requests. A slow app's window-readiness wait no longer blocks the next launch.
Actual launches retain at least eight seconds of spacing (or a larger configured
interval); reused windows retain entry pacing. This is not an all-at-once burst.

After the launch phase, ready windows are arranged through the existing single
compositor queue. First-frame/shown/title callbacks and reused-app shortcuts
cannot move windows during startup. Each entry has a 30-second readiness budget
from accepted launch, at least one second of observed app/window settling in the
reconciliation pass, and ten seconds of layout retry from its first attempt.
Other windows' initial turns do not consume its retry budget. Ready apps proceed
without waiting for a slow or unavailable app; expired entries remain recoverable.

Launch acceptance alone never consumes a previous-desktop record, including
legacy command records. Manual archives, unchanged-byte retirement, LibreOffice
ownership/request deduplication and durable crash checkpoints remain intact.
The spinner covers both phases. Cancellation stops queued work, not apps already
opened. No live restore, logout or Shell restart is triggered by upgrading.
Virtual-time regressions demonstrate ordering, not real desktop speed or immunity
to GNOME/driver hangs. Portable backends are unchanged.

GNOME full integration supports Shell 50 and 51. On Ubuntu 26.10/GNOME 51,
an existing enabled preference can coexist with cached incompatible metadata.
After installing the compatible update, log out and back in once when the manager
shows pending-login status. No automatic logout or validation bypass is performed.

### LibreOffice document recovery in 3.5.33 (GNOME)

Document candidates must unambiguously match their individual window titles.
The shared process's original argv is not treated as its current document list;
legacy saved file lists are filtered by the same ownership rule before reopening.
Ambiguous or missing documents are retained for manual review, not replaced by
a misleading blank-window launch. Filename/title inference is not an authoritative
LibreOffice document API and may leave uncertain records unresolved.

Automatic previous-desktop recovery selects the newest capture generation per
application. Superseded records and already requested documents receive durable,
hashed dispositions, so consuming newer records or failing placement cannot
promote old files into the next login queue. Pending requests are shared across
LibreOffice launchers and queues; confirmed live documents are reused.

Original record bytes are copied privately to
`~/.config/sessionsifu/currentSession/manualRecovery/`. These archives are excluded
from automatic login recovery and are never automatically purged. Use **Restore
previous desktop now** for explicit recovery; it includes retained generations
and archives, without truncating them to the historical `windows_count`. This is
a broad manual recovery action: review the saved records first, because it can
request older documents as well as the latest desktop. Exact duplicate records
and already observed/requested documents are suppressed. Historical copies are
not consumed by that action. Named sessions retain their existing selection UI.

The replay ledger is bounded to 4,096 record hashes/512 KiB and contains no paths.
Invalid or over-capacity replay metadata fails closed for automatic restoration;
explicit manual recovery remains available. Keep or remove archive files only
through a deliberate user decision; SessionSifu does not discard them to make room.
Closing-window writes are cancelled; deferred cleanup compares bytes and protects
newer/current records and shutdown snapshots. Native-operation pacing is unchanged.

### Layout safeguards in 3.5.32

Cancellation and window lifetime are rechecked after asynchronous layout waits.
Monitor changes invalidate older geometry requests and pause new layout/paired
tiling for one second after the last change, without pausing app launches.
Unmaximize retains its minimum 500 ms settle delay and must be observed complete
within two seconds before resizing; unresolved records remain available for retry.
These checks do not establish immunity to native compositor or driver hangs.

### Conservative scheduling in 3.5.31

SessionSifu now groups GNOME named restores by application, registers
expected windows before processing each group, and avoids fresh-launch delays
when reusing an app. Actual launches still retain at least eight seconds of
spacing. Late layouts share a final retry pass; unresolved records remain saved.
Readiness signals supplement polling, while window-settle delays, crash markers
and serialized native operations remain intact. Simulated regression timings
are not live-desktop benchmarks. See [performance notes](PERFORMANCE.md).

## Portable restore outcomes

Windows/macOS/KDE/general-Linux application groups restore serially on a worker.
Existing apps are reused and document requests are combined. Newly launched
windows get a bounded readiness wait. The result and private journal retain
per-window completed, deferred, failed or cancelled outcomes; the window count
is the completed count. Retry targets explicit unfinished window IDs only.
Cancel stops remaining work, not processes already launched.
See [audit notes](STABILITY_AUDIT.md) for timing and verification limits.
It covers named sessions, rolling automatic history and the optional previous-
desktop restore on GNOME, KDE Plasma, Windows, macOS and portable Linux.

## Restore performance and activity indicator

Version 3.5.24 counts time already spent on launch readiness and layout toward
the pacing interval instead of adding the entire pause afterward. The eight-
second launch pacing floor is unchanged, and time queued behind a screenshot before
launch does not count toward it. Fixed window-settle delays remain fixed. For
example, 1.75 seconds of work leaves 6.25 seconds of an eight-second interval,
not eight more seconds. These are scheduler timings, not measured application
startup speedups; slow applications can still need their readiness timeout.
In 3.5.31 this gap applies to actual launches (including additional documents),
not every reused window. Expected windows are registered by application group;
unmatched layouts share a final retry pass rather than blocking each record.

The yin-yang panel icon gains a native animated spinner for the full restore
queue, including planning and waits. Open its menu for the current progress.
Recall saving has an independent activity state and cannot prematurely stop a
restore's spinner. When idle, the spinner stops and the normal icon preference
is restored; accessibility/reduced-motion settings remain controlled by GNOME.

## Choose the right kind of restore

| Source | Retention | Best use |
| --- | --- | --- |
| Named session | Until you delete it | A reusable work, study or project layout |
| Automatic history | Five newest completed snapshots | Recovering a recent desktop arrangement |
| Previous desktop | Latest logout/shutdown records | Rebuilding the last desktop after login |

All three restore application windows and supported public state. They are
separate from Privacy Recall: Recall is an opt-in visual/search history and does
not silently launch applications.

## Save a named session

1. Arrange the applications, workspaces and displays you want to keep.
2. Open SessionSifu, enter a name under **Save current desktop**, and choose
   **Save**. On GNOME you can also save from the top-bar menu.
3. Confirm that the new entry appears under **Saved sessions**.

Automatic history uses the interval selected in the manager and retains only
the five newest completed snapshots. A save already in progress is never
overlapped by another timer callback.

## Preview and restore

1. Select **Restore** beside a named session or automatic snapshot.
2. Review the application groups. Clear anything you do not want to launch or
   rearrange.
3. Confirm the preview. Canceling, or confirming an empty selection, launches
   nothing.

The preview is an execution boundary: only the selected application identities
may be restored. SessionSifu then handles one application group at a time and
paces window changes so a slow launcher cannot create concurrent compositor
work.

If an application is already running, SessionSifu reuses its matching windows
and applies the saved workspace, monitor, geometry and supported window state.
It does not open a duplicate instance merely to move an existing window. Saved
documents that are not already open may still be passed to an application that
declares support for their real file type.

## Restore the previous desktop after login

Enable **Restore previous desktop after login** only when you want automatic
recovery. SessionSifu waits for its startup delay, rejects helper and command-
only processes, then restores visible desktop applications through the same
paced queue used by manual restoration. On GNOME/Wayland, the queue continues
through all eligible application groups, with at least eight seconds between
actual launch requests; reusing a running app does not trigger that launch gap.
Applications with an enabled XDG autostart entry are left to the desktop's
login manager, preventing SessionSifu from racing that launcher and opening a
second instance. They remain available in explicit manual restores.
Automatic previous-desktop records are deduplicated and capped at the newest recorded
window count, with a defensive maximum of 32 records per application. Excess
and unavailable records remain on disk. A launched application has up to
30 seconds to become running with a window; timeouts retain its records and
do not block subsequent applications. Named manual sessions retain their
selected records rather than using the historical-record pruning rules.

If automatic retry protection is active after a desktop restart, use
**Restore previous desktop now** in the manager or **Restore Previous Desktop**
in the GNOME top-bar menu. This bypasses only the automatic retry timer; the
application, selection and compositor safety checks remain active.

Successfully handled active previous-session records are retired after the restore;
their preserved historical archive copies remain manual-only. Superseded and
document-requested records never become automatic retries solely because a
layout failed. Records that could not be handled remain available for manual review. This
prevents old successful entries from accumulating into a large duplicate launch
burst on a later login. A record updated during recovery is not deleted.
Version 3.5.29 also protects records throughout logout/reboot/power-off and
cancels pending tracking saves. Automatic history waits while restoration is
active. LibreOffice WM_CLASS transitions migrate one native-window record;
layout matching accepts the same document title across Start Center and
document classes. In 3.5.31 unmatched layouts share a final ten-second retry
budget; native operations can outlast that budget and are never force-aborted.
The queue records the application in flight before launching it. After an
interruption, automatic recovery pauses for ten minutes and holds that specific
application for 24 hours; other applications remain eligible at the next login.
Legacy timestamps from before this checkpoint mechanism use only the ten-minute
pause, so yesterday's marker cannot block today's desktop. Expiry permits the
next requested restore; it does not launch a retry timer in the background.

The manager's **Restore progress** row updates while the queue runs and reports
paused, interrupted, failed and finished attempts. The final count includes
unavailable, deferred and failed records. Queue completion confirms that launch
requests were processed; it does not prove that an application recovered every
document or private state. A second restore request cannot overlap the active
queue. Disabling the integration cancels pending restore work.

### GNOME compositor-operation coordination

Version 3.5.24 uses one shared queue for SessionSifu launch requests, window
placement and native Recall screenshots, including requests from separate UI
and restore objects. A screenshot keeps its slot until its native callback
returns; JavaScript does not pretend a timed-out native operation has ended.
Privacy and window-lifetime checks run again when queued work actually starts.
This serializes SessionSifu's own operations, not every application's rendering
or other GNOME extensions.

Version 3.5.30 also routes paired-window resizing and raising
through that queue. Resize bursts use the latest geometry rather than replaying
each signal. Both windows must still be managed, paired together and on the same
monitor/workspace at execution time. Invalid or crossed edges are rejected,
valid geometry is clipped to the current work area, and closing a window,
ending its grab or disabling/re-enabling the extension invalidates pending work.
Recursion guards prevent paired raised/size-changed signals from feeding back.
These checks do not prove immunity to a native Mutter or graphics-driver hang;
a GLib watchdog cannot run while the Shell's own main thread is blocked.

Since 3.5.22, native Recall capture is also suspended for the **whole restore**,
including application readiness waits. Preview caching resumes after 2.5 seconds
of settling. Metadata recording remains available; snapshots made during this
period can be metadata-only. Display changes invalidate queued captures and use
the same settling period. Previously, individual calls were serialized but a
capture could start between launch and the application's first stable window.
Command-line fallback launches now use the queue as well.

Destroyed window actors are rejected. Missing saved workspaces are not passed
to native launch contexts: launch uses the current workspace, then the normal
layout step recreates and moves to the saved workspace. Shutdown guards prevent
late capture work and activity callbacks from rebuilding panel actors.

New-window callbacks wait for RUNNING state (at most 30 seconds) and cannot
reuse mappings from an expired restore. A previous-session record is retained
if no matching window layout can be applied. Normal restore and Recall options
remain unchanged; this update does not disable automatic restoration.

The September 5 report showed GNOME Shell shutting down during restoration,
followed by client display-connection failures and an AMD driver use-after-free
warning during teardown. Those later errors do not establish the initiating
cause. The concurrency and lifecycle defects above are regression-tested, but
the tests do not prove the hardware-specific shutdown is eliminated. No live
crash reproduction or kernel configuration changes are part of release testing.

The September 6 recurrence was inspected for 3.5.22 using the local core dump, without
starting a live restore. GNOME Shell 50.1 first logged shutdown, then faulted in
`g_hash_table_lookup` through `libshell-18` while Mutter was disposing objects
under `meta_context_destroy`. The journal also reports disposed panel objects
in Ubuntu AppIndicators and an AMD `dc_stream_release` reference-count warning
afterward. Neither observation proves SessionSifu initiated the shutdown. The
3.5.22 regressions test the specific lifecycle and launch-boundary defects above;
they cannot certify that an upstream Shell/driver teardown fault is fixed.

## Firefox and browser-owned recovery on GNOME

Since 3.5.23, recognized GNOME desktop-launcher browsers own their tab/document
recovery. SessionSifu starts the browser only when needed, reuses STARTING or
RUNNING instances, and applies the saved window layout. It does not replay
saved local files (including PDFs and HTML pages) as additional browser tabs.
This also applies to old snapshots without changing or deleting their data.

Recognition uses the desktop `WebBrowser` category and known browser desktop
IDs/executable names, including Firefox native, Snap and Flatpak launchers.
Ordinary editors still reopen their saved files with per-restore deduplication.
The policy does not change capsules, portable adapters, or custom command-only
launchers without a recognized desktop entry.

Enable Firefox's **Settings → General → Startup → Open previous windows and
tabs** if you want its previous browsing session to return. SessionSifu does not
change this preference, read or rewrite Firefox's session store, recover private
tabs, or invent missing tabs if browser recovery is disabled. See
[Mozilla's session recovery guide](https://support.mozilla.org/en-US/kb/restore-previous-session).
Explicitly configured desktop launcher arguments remain controlled by that launcher.

## What can and cannot return

SessionSifu can restore observable application processes, supported local
documents and public window state. The exact geometry/workspace result depends
on the platform adapter and compositor capabilities documented in the main
[compatibility table](../README.md#compatibility).

Application-private memory is outside this boundary. Browser tabs, unsaved
editor buffers, terminal jobs, virtual desktops not exposed by the operating
system and protected application content return only when the application has
its own recovery feature or a supported SessionSifu deep-return adapter.

## Experimental Wayland session-management readiness

The portable Linux edition contains a deliberately limited readiness layer for
the provisional `xx_session_manager_v1` Wayland protocol. It is disabled by
default and is not advertised as normal restore support. Enable it only for
development testing by starting SessionSifu with:

```text
sessionsifu-portable --experimental-wayland-session-management --diagnostics
```

The equivalent environment flag is
`SESSIONSIFU_EXPERIMENTAL_WAYLAND_SESSION_MANAGEMENT=1`; it applies only to
that process and its children.

The GNOME settings schema also reserves the hidden
`experimental-wayland-session-management` switch for integration testing. A
normal installation leaves both controls off.

When enabled, SessionSifu checks that the current session is Wayland, that a
bounded registry probe is available and that the compositor advertises the
exact protocol. Failure at any step keeps the established adapter active. A
session file records the protocol name and version, whether it was advertised,
and only the identifiers explicitly claimed by a cooperating application.
Those claimed windows are excluded from legacy geometry placement so the two
mechanisms cannot race each other.

This does **not** make arbitrary applications protocol-aware. A participating
application must opt in before mapping its own window and must restore its own
state. SessionSifu does not inject objects into another process, rewrite Mutter
or KWin, infer ownership from titles, or turn this prototype on automatically.
Because the protocol is experimental and may change incompatibly, unsupported
versions fail closed and ordinary GNOME/KDE restoration remains unchanged.

## Verify a restore

- Check that each selected application has either reopened or reused a matching
  existing window.
- On GNOME/KDE, verify workspace and display placement after all windows have
  finished opening; geometry is deliberately not applied in parallel.
- Confirm restored documents individually. An untitled or unobservable file
  cannot be reconstructed generically.
- If the result is incomplete, keep the saved session and collect the current-
  boot diagnostics before retrying.

See [Troubleshooting](TROUBLESHOOTING.md#restore-reports-success-but-windows-do-not-move-or-reopen)
for recovery steps and [Architecture](ARCHITECTURE.md) for the queue, validation
and platform boundaries.
