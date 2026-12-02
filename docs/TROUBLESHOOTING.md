# Troubleshooting

## Enabled preference, but no top-bar icon on GNOME 51

GNOME's enabled preference is not proof that an extension is running. A GNOME
50-only installation can report `Enabled: Yes` and `State: OUT OF DATE` together
after upgrading to Ubuntu 26.10 / GNOME 51. Version 3.5.35 supports
GNOME 50 and 51 and replaces removed St widget orientation properties.

The manager distinguishes incompatible/startup-error states and verifies the
live SessionSifu API before reporting activation success. GNOME 51's cached
metadata is refreshed at the next login: its advertised `ReloadExtension` method
is deprecated and does not work. The manager shows the pending-login state rather
than repeatedly reinstalling the same fix or claiming success. It does not disable
version validation, force a logout or trigger a restore.

## An application opens twice after login

Update SessionSifu to 3.5.35. Automatic previous-desktop recovery now detects
enabled XDG autostart entries and leaves those applications to the desktop
login manager. Explicit manual restores can still launch them. If duplication
continues, check for multiple differently named files in `~/.config/autostart`
and `/etc/xdg/autostart`, or a separate systemd user service for the same app.

## 3.5.24 vault and restore diagnostics

If the Recall key is unavailable, unlock the OS credential store and retry.
Do not delete the fallback key or key-identity descriptor. Damaged records are
retained and logged while healthy records remain searchable. Missing support
modules can be restored with **Download & Repair** in Updates.

Portable restore journals now report partial completion and support unfinished-
window retries. A GNOME compositor timeout deliberately blocks overlapping native
operations; retain diagnostics and saved sessions. If its callback never returns,
use a normal logout/login after saving work. See [audit notes](STABILITY_AUDIT.md).

## Firefox appears to restore twice

Update the GNOME integration to 3.5.24, then log out/in once to load it.
SessionSifu now reuses a browser's STARTING state and does not reopen saved
documents in recognized browsers. Firefox handles its own tabs; SessionSifu
handles launching and window layout. Regular editor document recovery remains
unchanged. Older snapshots do not need to be deleted.

If duplicates remain, check separate desktop autostart entries, other session
managers, Firefox session-manager add-ons, and custom launcher arguments. Two
starts on opposite sides of a desktop crash are not proof of a double launch
within one restoration. See [browser recovery](RESTORE_GUIDE.md#firefox-and-browser-owned-recovery-on-gnome).

## Wayland returns to a black screen while restoring a session

### GNOME 51 remains running but stops responding

An accessibility "unresponsive app" message and a Mutter D-Bus timeout establish
an unresponsive Shell, not the responsible extension or a JavaScript spin loop.
Keep this separate from a native crash (core dump) or whole-system lockup. A
nearby transient window event is correlation, not evidence that its application
caused the hang. Capture a live stack from a separate TTY/SSH session if possible;
do not restart the Shell, signal processes, or retry restoration to reproduce it
on a working desktop with unsaved data.

The 3.5.37 responsiveness fix removes the synchronous settings flush from
SessionSifu's window-created handler, filters infrastructure windows before
tracking, serializes background window-save batches, releases their cancellation
tokens on completion, and prevents late completions from restarting a disabled
tracker. Background argv document discovery is metadata-only, so disconnected
document mounts cannot block that path. Restore-time document validation and
durable crash/retry checkpoints remain in place. These changes do not migrate,
prune or rewrite recovery records, change capture intervals, or establish the
cause of an observed freeze. Slow restore-time filesystem access remains a
separate diagnostic consideration.

If the journal also reports disposed search-result actors, temporarily disable
optional Web Search Provider and Snapd Search Provider extensions individually
and record their previous enabled state. This is reversible isolation, not a
confirmed fix for a Shell hang. Installed-application search still works without
these optional web/store providers. Do not blanket-disable unrelated extensions,
delete old recovery records, or infer that all installed provider versions have
the same upstream bug. A normal logout/login after saving work is needed to
ensure replaced SessionSifu modules are loaded; do not hot-reload Wayland.

SessionSifu 3.5.24 additionally suspends native Recall screenshots throughout
restoration, waits briefly after display changes, rejects destroyed window
actors and validates launch workspace indices. Late shutdown callbacks cannot
recreate the panel indicator or start another Recall save. Metadata-only Recall
entries during restoration are expected; screenshots resume afterward.

Versions 3.5.20–3.5.24 address overlapping SessionSifu compositor operations and stale
window callbacks. Launch requests, layout changes and native Recall captures
now share one queue across the extension's UI and restoration objects. This
does not disable automatic restoration or Recall. Earlier releases serialized
some individual callers but did not coordinate all of them.

The September 5–6 shutdowns are not conclusively attributed to these races. Logs
show client failures and an AMD driver warning *after* GNOME began shutting
down; these are not proof of the initiating cause. If it recurs, retain the
GNOME Shell and kernel journal for the affected boot and note the loaded
extension version. See [the restoration guide](RESTORE_GUIDE.md#gnome-compositor-operation-coordination)
for the verified fixes, September 6 native core-dump findings and test limitations.
Do not repeatedly retry a failing restore: keep the saved records, and report
the current-boot Shell/kernel errors. Do not publicly upload a full core dump;
it can contain private application and desktop data.

Version 3.5.18 addressed a suspected startup race on GNOME Shell 50:
an application in the `STARTING` state could already expose a half-mapped
window, and immediate monitor/geometry/workspace changes could race its active
StartupNotify transaction. SessionSifu now waits for the normal shown/title
settle callbacks before touching such a window. Immediate reuse is limited to
applications that GNOME reports as stably `RUNNING`.

Version 3.5.19 removed the four-application/two-window whole-attempt limit from
3.5.18. Both recovery modes process all eligible groups sequentially, keeping
eight seconds between application groups and at least 750 milliseconds between
window mutations. Historical records are bounded by their saved window count
(maximum 32 per app). A 30-second readiness timeout retains slow-app records
and lets the queue continue. A single queue owner prevents overlapping restores.

In 3.5.31 the eight-second gap is tied to actual launch requests rather than
every application group or reused window. The existing window-settle delays and
serialized native operations remain intact. Late layouts share one final retry
pass, and unresolved records remain saved; this does not guarantee immunity
from a native compositor or graphics-driver hang.

An interrupted restore pauses automatic recovery for ten minutes and holds only
the application in flight for 24 hours. At the next eligible login other apps
can recover. **Restore Now** bypasses the automatic pause and app hold while
keeping launch validation and pacing. Legacy markers from yesterday no longer
block restoration today. There is no automatic background retry at expiry.

If the affected desktop cannot remain open long enough to update, disable the
extension from a text console, log back in, update SessionSifu, then enable the
integration again:

```sh
gnome-extensions disable sessionsifu@local
```

The fix does not delete named sessions or Recall history. After updating, use
the restore preview to deselect applications that you do not want to relaunch.
Check **Restore progress** in the manager: it reports preparation, application
or window progress, a paused/interrupted attempt, and the retained/skipped count.
If it reports **Automatic restore paused**, inspect the saved selection and use
manual recovery. A finished queue is not proof that an app recovered its own
tabs or unsaved data. Failed/unavailable records stay available, and a live
record rewritten while the queue waits is not deleted.

## The control panel does not open after an in-app update

Version 3.4.0 introduced several support modules, while an updater embedded in
older releases copied only the main launcher and Recall engine. A partially
applied update therefore failed at startup with
`ModuleNotFoundError: restore_journal`; session restoration and Recall
finalization were unavailable for the same reason.

Install SessionSifu 3.4.1 or newer from the complete Debian package. The repair
release keeps the restore journal in the two-file compatibility payload, so it
boots through the old update path, and its current updater installs every
support module before atomically activating the launcher. If the legacy updater
omitted optional modules, the Updates section displays **Repair Installation**
and accepts a signed package of the same version. Existing sessions and encrypted
Recall records under `~/.config/sessionsifu/` are not removed.

To confirm this exact failure before repairing, run:

```sh
journalctl --user -b --no-pager | grep -A4 -B2 'restore_journal'
```

## The extension does not exist

Open SessionSifu and select **Install & Enable**. The application installs the
extension bundle shipped inside the Debian package. Log out and back in if the
manager says a new login is required.

## The top-bar icon is missing after an upgrade

Open SessionSifu and select **Update Integration**. A per-user GNOME extension
overrides the system extension, so upgrading only the Debian files may leave an
older per-user copy active until SessionSifu replaces it. Log out and back in
after the replacement.

Check the installed integration with:

```sh
gnome-extensions info sessionsifu@local
```

## Automatic history is empty

Confirm that **Continuously save this desktop** is enabled. The first automatic
snapshot is created shortly after the extension starts. You can select **Save
Now** to test the capture path immediately.

Automatic files should appear in:

```sh
ls -l ~/.config/sessionsifu/history/
```

If the manager shows an integration-version warning, update the integration and
start a new login session before testing snapshots.

## Privacy Recall is empty

If **Capture Now** reports that `CaptureRecallNow` is unknown after an upgrade,
the application and the copy still loaded by GNOME Shell are different versions.
SessionSifu 2.5.0 and later reload the extension automatically when capture is
requested; the Integration row also exposes **Reload Integration**. Log out and
back in only if GNOME cannot complete that live reload.

Recall metadata should complete quickly even when open-file capture is enabled.
Optional JPEG encoding, OCR and encryption continue in separate helpers; under
sustained load SessionSifu may skip a preview while retaining the corresponding
searchable metadata snapshot. This is expected overload protection, not lost
history. Successful finalization moves records and previews into encrypted
`recall/vault/*.ssrec` and `*.ssimg` envelopes; temporary JSON/JPEG/PNG files are
removed whether finalization succeeds or fails. The **Capture diagnostics** row
shows the last state, reason, duration, preview count, vault size and key backend.

Privacy Recall is intentionally disabled by default. Enable it explicitly in
the manager, confirm the top-bar or tray control reports **Active**, then use
**Capture Now**. Check that the application is not matched by an exclusion.
GNOME entries are stored under `~/.config/sessionsifu/recall/`; portable builds
use the `recall/` folder below their platform-specific SessionSifu data path.

Turning Recall off pauses capture without deleting earlier entries. Use
per-card deletion, application/website/time deletion or **Delete All** in the
manager to remove the timeline permanently.

Changing **Excluded applications** takes effect immediately and deletes affected
encrypted entries because their pixels cannot be safely redacted. Website
filters apply only when the browser exposes an observable URL; private browsing
detection is not universally available on Linux.

If OCR results are absent, confirm **Capture screenshot previews** and **Index
screenshot text with local OCR** are both enabled and that `tesseract --version`
works. OCR applies to new captures and cannot be added retroactively. Search
accepts exact words, useful word prefixes and small OCR substitutions; a word
that Tesseract omitted entirely still cannot be found. SessionSifu 3.1.9 and
newer include verified Czech and English recognition data in the installation
and signed in-app update package; no separate `tesseract-ocr-ces` package is
needed. The models are selected together for mixed-language interfaces and run
locally. OCR is never inferred from the main Recall switch. If diagnostics report
the private fallback key, install/configure a Secret Service-compatible keyring
and restart SessionSifu before enabling visual capture.

For a system installation, verify the bundled models with:

```sh
tesseract --tessdata-dir /usr/share/sessionsifu/tessdata --list-langs
```

For an in-app user-local update, use
`~/.local/share/sessionsifu/tessdata` instead. The output should include `ces`
and `eng`. If the directory is absent, install/update to 3.1.9 or newer rather
than downloading an unverified model manually.

New captures normally contain display previews and a separate image for each
eligible open window. An individual card can still say that no preview is
available when the window was minimized/unmapped, the platform denied screen
recording, the 64-window safety limit was reached, or privacy checks discarded
its pixels. Older entries are not retroactively upgraded; they continue to use
an in-memory crop of their display preview. If every new entry is metadata-only,
check **Capture screenshot previews**, session-lock state, application
exclusions and the last **Capture diagnostics** reason.

Use **Browse N windows** on a Recall card to inspect each captured window
separately. The gallery lists linked window images first and display overviews
after them; Previous/Next does not decrypt images until they are selected.
Version 3.1.8 and newer preprocess a private OCR-only copy with grayscale contrast,
bounded upscaling and sharpening, then deletes it immediately. The compressed
encrypted preview itself is not enlarged. Version 3.1.7 and newer store
confidence-filtered OCR word coordinates with new
captures and outline the words matching the current query. Older captures keep
their searchable OCR text but cannot be highlighted retroactively because they
contain no word coordinates. A title/application/file match also has no visual
box unless the same query appears in the screenshot OCR.

The Recall browser searches automatically after a short typing pause. Results
are listed newest first; use application/date filters instead of a separate
timeline slider. **View screenshots** opens every window image belonging to the
saved moment and starts on the matched window. Less common copy and privacy
deletion actions are under **More**.

## Recall captures less often or has no screenshots on battery

This is expected since version 3.5.26. SessionSifu uses at least a 15-minute Recall
interval on battery and at least 30 minutes at 20% charge or below. At 10% or
below, new Recall moments pause until charge recovers or AC power returns.
Screenshot previews are withheld at 20% or below and while the operating system
reports power-saver mode. OCR is deferred on battery and resumes for one newest
deferred moment after AC power returns.

The interval shown in settings remains the user's AC preference; SessionSifu
does not overwrite it when power changes. To verify the behavior, connect AC,
leave power-saver mode, and wait for the configured interval. A manual named
session save is not blocked by this policy. If the machine is on AC but remains
in low-power behavior, check the desktop's power-profile setting and whether
UPower reports the battery as discharging.

## The Recall search shortcut does not open

The shortcut is independent of Recall capture, so it can search existing
history while capture is paused. Open SessionSifu, ensure **Global Recall
search shortcut** is enabled, select **Change…**, press a combination not
already reserved by Ubuntu or another extension, and use **Open Search** to
verify the popup target. SessionSifu applies the setting immediately through
GNOME's standard Custom Shortcuts service. You can also verify the
**SessionSifu Recall Search** entry under Ubuntu **Settings → Keyboard → View
and Customize Shortcuts → Custom Shortcuts**.

On KDE/Wayland or general Linux, approve the XDG desktop-portal shortcut
request. On macOS, allow SessionSifu under **Privacy & Security → Input
Monitoring**. Windows reports a conflict when another program already owns the
shortcut. Portable editions accept Ctrl/Alt/Shift/Super plus Space, A-Z or 0-9.
The top-bar/tray **Browse Recall Snapshots…** action remains available as a
fallback.

## A capsule opens the existing Signal instance

Update to 3.5.17 or newer. Signal releases after 7.80 stopped honoring the
historical `--user-data-dir` switch, so SessionSifu now blocks Signal in the
legacy profile backend. All legacy profile-only launches are blocked because
they are not OS containers. Choose **Isolated Flatpak capsule**, enter `signal`
(or `org.signal.Signal`), and review the permission plan. The Flatpak must
already be installed; SessionSifu never replaces the official Signal package
or installs an unreviewed package silently.

The Flatpak capsule uses separate config, data, cache and state paths and
cannot fall back to the host executable. It may therefore show Signal's first
run/linking screen. This is expected and proves it did not reuse the existing
local Signal identity. It is not network anonymity: use **Require offline
launch** to deny networking, understanding that Signal cannot communicate in
that mode.

## A restored application does not reopen its document

SessionSifu checks process descriptors, explicit process arguments and GNOME's
recent-file database. The filename must appear in the window title for the
recent-file fallback. Files absent from all three sources cannot be observed;
check whether the application provides its own reopen or crash-recovery option.

Untitled and unsaved in-memory documents, deleted files and applications whose
desktop entry does not declare a document MIME type cannot be restored
generically. Protocol-only launchers are deliberately excluded even when their
command line contains `%U`.

## Restore reports success but windows do not move or reopen

Update to 3.5.17 or newer. Older releases filtered out an application when it
was already running and had no restorable document, which made restoration look
successful without applying its saved window layout. Current releases restore
matching existing windows and process every application through one paced queue.

If automatic retry protection paused restoration after a recent desktop restart,
use **Restore previous desktop now** in the manager or **Restore Previous
Desktop** in the top-bar menu. This manual action keeps the normal application,
window and compositor safety checks. Successfully restored previous-session
records are then retired; records that fail remain available for another attempt.

## SessionSifu was turned off from the top bar

Open SessionSifu from the application grid and select **Enable**. If GNOME says
a new login is required, log out and back in once.

## GNOME Shell or Wayland restarted during restoration

Upgrade to SessionSifu 1.2.3 or newer and select **Update Integration**, then
log out and back in. Version 1.2.3 retains the stale-window safeguards from
1.2.2, paces application launches, waits for new windows to initialize and
stops restore work as soon as logout, reboot or shutdown is confirmed.

If a restart still occurs, capture the current-boot journal before logging out:

```sh
journalctl --user -b -o short-iso _COMM=gnome-shell
```

Include the lines containing `GNOME Shell crashed` and the following stack trace
in a bug report.

## Restoration reopens windows but not their content

This is expected for applications that do not expose recovery support.
SessionSifu reconstructs processes and GNOME window state; application-private
state such as browser tabs, editor buffers or terminal jobs remains the
application's responsibility.

## An update check fails

Confirm that GitHub and `raw.githubusercontent.com` are reachable. SessionSifu
rejects redirects outside the official repository, oversized packages and any
package whose size or SHA-256 digest differs from `updates/latest.json`.

In-app updates require `dpkg-deb` to extract the verified archive, but do not
use the package manager to install it. Updated files are placed below
`~/.local/bin`, `~/.local/share` and `~/.config/autostart`. Install the Debian
package manually once if the initial runtime dependencies are not present.

Version 2.5 authenticates the manifest with Ed25519 before checking package
origin, size and SHA-256. Never bypass a signature, expiry or rollback error.
Versions 2.4 and older need one manual 2.5 package installation because they do
not understand the signed update channel.

The signed stable channel offers 3.5.35, including GNOME 51 compatibility, LibreOffice recovery fixes, layout safety guards and conservative restore scheduling,
paired tiling hardening,
the 3.5.28 autostart fix and shutdown/LibreOffice recovery corrections.
A source commit or version bump
alone does not update this channel: the package, manifest and Ed25519 signature
must be published together. A short GitHub raw-content cache delay can return
the previous valid manifest immediately after publication; retry normally
rather than bypassing verification. The historical 3.5.27 hashes remain in the
[release verification record](RELEASE_3.5.27_VERIFICATION.md).

## Version 3.0.1 does not start after an in-app update

Version 3.0.1's user-local updater omitted the new Recall engine module, so the
launcher can exit with `ModuleNotFoundError: recall_engine`. Install 3.1.1 from
the GitHub Release with `sudo apt install ./sessionsifu_3.1.1_all.deb`; this
recovery does not remove saved sessions or Recall history. Version 3.1.1 installs
its private Python module before activating the launcher and tests the resulting
user-local program during every Debian build.

## A session came from another computer or person

Do not restore it. Session JSON contains executable and argument information and
must be treated as active configuration. Version 2.5 no longer interprets saved
arguments as shell syntax, but restore still executes the recorded program. Use
only sessions produced by the trusted local installation. If a
foreign session was copied into `~/.config/sessionsifu/sessions/`, move it out
without opening/restoring it and report unexpected behavior through
[SECURITY.md](../SECURITY.md).

## Check local data permissions

Version 2.5 migrates all owned POSIX SessionSifu directories to `0700` and
regular files to `0600`, without following symlinks. Keep the data below your
private home configuration directory and use device encryption. Avoid recursive
permission commands: they
can damage ownership or make data more accessible. See [PRIVACY.md](PRIVACY.md)
for the complete storage map and deletion guidance.

## Diagnostic logs

GNOME Shell extension messages are available in the user journal:

```sh
journalctl --user -b | grep -i sessionsifu
```

For a live extension error, inspect GNOME Shell messages around the time the
extension was enabled or a snapshot was requested.
