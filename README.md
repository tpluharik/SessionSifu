<p align="center">
  <img src="branding/sessionsifu-logo.svg" alt="SessionSifu — desktop session restoration" width="620">
</p>

<p align="center">
  <a href="https://github.com/sponsors/tpluharik"><img src="https://img.shields.io/badge/Sponsor-SessionSifu-EA4AAA?logo=githubsponsors&amp;logoColor=white" alt="Sponsor SessionSifu on GitHub"></a>
</p>

<p align="center">
  If SessionSifu makes your desktop easier to live with, you can support its continued development through <a href="https://github.com/sponsors/tpluharik">GitHub Sponsors</a>.
</p>

# SessionSifu 3 — Save · Resume · Find

SessionSifu preserves work continuity. **Save** named projects or automatic
snapshots, **Resume** selected applications, documents and window layouts, and
**Find** past context in an optional encrypted local visual timeline.

Version 3.5.38 opens GNOME restore applications first, then arranges ready windows
serially. One slow startup no longer blocks the remaining paced launches. The
eight-second launch floor, settling, crash checkpoints, document deduplication
and manual recovery records are preserved. Synthetic tests verify ordering and
slow-app isolation; native desktop speed and stability are not guaranteed. See
the [restore workflow](docs/RESTORE_GUIDE.md) and
[release verification](docs/RELEASE_3.5.38_VERIFICATION.md).

Publication status (30 December 2026): [3.5.38 is published](https://github.com/tpluharik/SessionSifu/releases/tag/v3.5.38).
The signed native and portable update indexes and public downloads are verified,
including native updater versions 3.5.34–3.5.37. Raw upstream Pillow audit findings
remain visible alongside verified downstream-fix evidence. Snap Store publication
is blocked by expired store credentials; Windows production publication remains
withheld pending SignPath. See the verification record for evidence and limits.

It also retains 3.5.37's background-tracking safeguards, coalesces
busy-desktop save events into one serial queue, and avoids document-path probes
on disconnected mounts during capture. Recovery data, restore validation and
crash/retry checkpoints are preserved. These fixes reduce confirmed blocking
risks; they do not establish the cause of an observed GNOME freeze. See
[GNOME responsiveness](docs/TROUBLESHOOTING.md#gnome-51-remains-running-but-stops-responding)
and [3.5.37 verification](docs/RELEASE_3.5.37_VERIFICATION.md).

Version 3.5.38 supports Ubuntu 26.04/GNOME Shell 50 and Ubuntu 26.10/GNOME
Shell 51. Version 3.5.38 combines the GNOME integration with an
encrypted, per-window OCR activity timeline across GNOME, Windows, macOS, KDE
Plasma 6 and other Linux desktops. Czech and English OCR data ships with the
installer and verified update. Recall previews support two-finger panning,
native pinch zoom and Ctrl+scroll zoom. Search now prefers text exposed through
the application accessibility interface before falling back to OCR, shows
per-capture completeness, and redacts recognized private/protected contexts.
Adaptive capture intervals reduce battery and electricity use, suspend visual
Recall in low-power states, reuse unchanged OCR data and avoid unnecessary
preview or hidden-interface refreshes.
The release retains the 3.5.33 fixes for GNOME LibreOffice document replay: it captures files per
window, distinguishes accepted opens from pending placement, and deduplicates
requests across restore queues and suite launchers. Superseded records are
manual-only, with private original-byte archives preserved for explicit recovery.
Close events during restoration are reconciled afterward without deleting newer
live records or weakening shutdown protection.
The release retains the 3.5.32 guards across asynchronous waits, invalidates stale
requests on monitor changes and waits for observed unmaximization before resize.
Monitor changes pause geometry and paired tiling for one second; unresolved
records remain available when the two-second unmaximize deadline is reached.
These isolated-tested safeguards do not establish native Wayland stability or
attribute the reported 8 October session-wide logouts to SessionSifu.
The release retains 3.5.31 GNOME restore scheduling: named restores group expected
windows by application, running apps avoid fresh-launch gaps, readiness signals
supplement polling, and unmatched layouts share a bounded final retry pass.
Saved-record preparation uses bounded asynchronous reads and window matching
uses a transient exact-title/class index. Actual launches keep at least eight
seconds of spacing; settle delays, native-operation serialization and recovery
records remain protected. Simulated timings are not live-desktop benchmarks.
The release also retains the 3.5.30 GNOME paired-window tiling hardening: invalid geometry is
rejected, resize/raise operations share the compositor queue, recursive signals
are guarded and stale requests are cancelled when window pairs or lifetimes
change. These checks are not a guarantee against native compositor/driver hangs.
Recall search now reuses a bounded memory-only index, runs outside the interface
thread and renders results in 24-item pages, so typing and browsing do not
repeatedly decrypt every record or decode every screenshot.
Workspace Capsules now default to installed Flatpak applications on Linux,
use capsule-specific clean app data, remove broad host-file and credential-agent
access, and fail closed rather than letting Signal or another unsupported app
join an existing host process. This separates local application identity; it
does not conceal the computer's network address. Capsule setup discovers
installed Flatpaks and presents them by name; choosing one automatically assigns
its communications, browser, development, document or generic isolation profile.
Automatic login restoration launches only visible desktop applications; Shell
helpers and command-only processes are rejected, and application groups are
bounded and paced to protect GNOME Shell and the Wayland compositor. Restoration
also handles matching windows from applications that are already running, and
successful previous-session records are retired instead of accumulating across logins.
Version 3.5.24 coordinates launches, window layout and Recall screenshots through
one compositor-operation queue, cancels stale layout callbacks and retains
records whose window layout could not be applied. See the
[restore safety notes](docs/RESTORE_GUIDE.md#gnome-compositor-operation-coordination)
for verification scope and the remaining hardware-specific crash investigation.
GNOME browser restoration now leaves tabs and local documents to browser-owned
recovery, while retaining window placement and reusing starting instances. See
[Firefox and browser recovery](docs/RESTORE_GUIDE.md#firefox-and-browser-owned-recovery-on-gnome).
The project is open source under GPL-3.0.

## Features

Version 3.5.25 adds an off-by-default, fail-closed readiness layer for the
provisional Wayland session-management protocol in portable Linux builds. It
detects compositor support at runtime, records bounded versioned metadata and
never applies legacy geometry operations to a window claimed by a cooperating
client. Normal GNOME/KDE restoration remains unchanged. See the
[experimental protocol boundary](docs/RESTORE_GUIDE.md#experimental-wayland-session-management-readiness).

Version 3.5.24 addresses the stability/performance audit: vault-key continuity,
partial restore reporting, background image/OCR work, incremental search and
bounded capture buffering. GNOME safety pacing remains in place. See the
[audit and verification notes](docs/STABILITY_AUDIT.md) for recovery instructions
and limits of automated testing.

- Manual named sessions from the application or top-bar menu.
- Rolling automatic history containing the five newest desktop snapshots.
- Snapshot intervals of 30 seconds, 1, 5, 10, 15 or 30 minutes.
- Ten minutes as the default snapshot interval, extended to at least 15 minutes on battery.
- Previewable restoration of an automatic or named session, with applications
  individually selectable before anything is launched.
- Reopening of documents discovered from process descriptors, launch arguments
  or GNOME's recent-file database.
- Optional restoration of the previous desktop after login.
- GNOME top-bar indicator for common actions.
- A top-bar **Turn Off SessionSifu** action that disables the integration.
- GTK 4/libadwaita manager and command-line client.
- One-click, user-local in-app updates backed by this GitHub repository.
- Debian package containing the manager, extension, schema and integration
  files.
- Dedicated yin-yang application and GNOME top-bar icons.
- Shared Qt manager and tray menu for portable desktop builds.
- Native Win32 window enumeration and geometry restoration.
- macOS System Events integration with explicit Accessibility diagnostics.
- KDE Plasma 6 Wayland support through `kdotool`, with X11 fallback.
- A common, validated JSON session format across portable platforms.
- Automated multi-platform builds and tagged GitHub Releases.
- **Privacy Recall**, a disabled-by-default encrypted visual timeline with
  compressed previews, on-device OCR, ranked text/related matches, exact file
  reopening, screenshot word highlighting, granular deletion, timed pauses,
  app/site filters, storage quotas and capture diagnostics. Screenshots, OCR
  and related-match ranking remain separate opt-ins.
- Real semantic related search can use a user-selected, strictly offline local
  embedding model; SessionSifu never downloads a model during capture/search.
- OCR diagnostics and selected-moment reindexing, scene grouping, timeline
  scrubbing, encrypted bookmarks, collections and private notes.
- Crash-safe restore journals with per-action outcomes and retry, plus monitor
  topology reconciliation when displays are rearranged or removed.
- Owner-private portable placement rules that keep an application's preferred
  monitor, workspace and geometry across future sessions, with optional
  title-specific overrides.
- Deep-return adapters for LibreOffice, JetBrains IDEs, VS Code, Obsidian and
  observable browser URLs.
- Local extractive Ask with snapshot citations, an opt-in read-only MCP stdio
  adapter, and authenticated password-encrypted transfer archives.
- A large Recall master-detail viewer with an every-window filmstrip,
  remembered Visual/Compact layouts, OCR match navigation and bounded 960,
  1440 or 1920-pixel preview quality.
- A live recording badge on the GNOME top-bar or portable tray icon while a
  Privacy Recall snapshot is being written.
- Per-window accessibility-text indexing, resumable file/editor/URL targets and
  explicit eligible/captured/missing/protected-window diagnostics.
- A bounded read-only JSON API over inherited stdin/stdout pipes for trusted
  launchers and integrations; SessionSifu opens no local network service.
- A refreshable installed-application picker for Workspace Capsules, with
  automatic fail-closed backend and per-application profile selection.
- A portable update checker that selects the current platform archive and
  verifies its release SHA-256 checksum before saving it.
- Reproducible synthetic work-continuity benchmarks plus SPDX SBOM and build
  provenance evidence attached by the release workflow.

## Recall walkthrough

![SessionSifu Save, Resume and Find walkthrough](docs/media/work-continuity-demo.webp)

The short walkthrough uses synthetic window titles and documents. It shows a
local capture, per-window OCR search, matching-word highlighting and gallery
navigation without publishing a real user's desktop. Download the
[MP4 version](docs/media/work-continuity-demo.mp4), or read the
[Recall workflow guide](docs/RECALL_GUIDE.md) for the complete controls and
privacy boundary.

## Compatibility

| Edition | Initial supported target | Restoration level |
| --- | --- |
| GNOME full integration | Ubuntu 26.04/GNOME 50 and Ubuntu 26.10/GNOME 51 | Applications, documents, workspaces, monitors, geometry and window state on supported desktops |
| GNOME portable | Other current GNOME/Linux desktops | Applications and documents; geometry when the compositor exposes it through X11 tools |
| KDE Plasma | Plasma 6 on Wayland or X11 | Applications, documents, geometry and virtual desktops when `kdotool` or `wmctrl` is available |
| Windows | Windows 10/11 x64 | Applications, documents and Win32 window geometry/state |
| macOS | macOS 12+, Apple silicon and Intel | Applications, documents and accessible window geometry after user permission |

GNOME Shell extensions are version-sensitive. SessionSifu metadata deliberately
declares Shell 50 and 51 rather than claiming compatibility with other major
GNOME releases. The portable GNOME edition exists for those systems without
loading private Shell code.

Platform security boundaries are respected. Windows virtual desktops, macOS
Spaces and native Wayland windows without a compositor integration are not
claimed as restored. See [ROADMAP.md](ROADMAP.md) for planned parity work.

## What is saved

SessionSifu records application identifiers, launch commands, process metadata,
window titles, workspace and monitor assignments, geometry, stacking/focus and
supported minimized, maximized, fullscreen, sticky and tiling state.

For each window, SessionSifu combines readable files exposed through
`/proc/<pid>/fd`, explicit paths or `file://` URIs in the process command line,
and an exact filename match from GNOME's `recently-used.xbel`. The most recently
modified matching bookmark is selected. This recovers documents from
applications such as LibreOffice that close the document descriptor after
loading it. Explicit and title-matched documents may live below hidden project
directories such as `~/.codex`; generic descriptor scanning still excludes
hidden application state, system resources, deleted files and special files.

At most 512 descriptors and 2,048 recent-file entries are examined, with at
most 32 paths saved per window. During restoration, each unique path is passed
only to a desktop launcher that declares a real document MIME type. Launchers
that register only URL schemes, such as Signal, never receive saved file paths.
Additional documents are sent even after the first application window has
started.

Linux does not provide a universal way to serialize another application's
private memory. SessionSifu can reopen an application and reconstruct its window
layout, but tabs, unsaved documents, terminal processes and other internal
content are restored only when that application provides its own recovery
support.

The same rule applies to Windows and macOS: SessionSifu records observable
process files and public window state, but it does not inspect or serialize
private application memory. Portable builds use `psutil` for best-effort
document discovery and pass only existing local files back to a relaunched
application.

Open-file restoration remains best effort when an application neither exposes a
file nor registers it with GNOME. Untitled or unsaved in-memory documents still
depend on the application's own crash-recovery behavior.

## Install or upgrade

### GNOME 50/51 full integration

Download `sessionsifu_3.5.38_all.deb` from the matching GitHub Release, or build it
locally, then install it with:

```sh
sudo apt install ./sessionsifu_3.5.38_all.deb
```

The Ubuntu 26.04 PPA is active at `ppa:tpluharik77/sessionsifu` and its amd64
package has passed Launchpad's clean remote build. Install or upgrade with:

```sh
sudo add-apt-repository ppa:tpluharik77/sessionsifu
sudo apt update
sudo apt install sessionsifu
```

See the [publishing guide](docs/PUBLISHING.md) for channel scope and maintainer
details.

The DEB and PPA package also require a standard GNOME extension-management
interface. APT first accepts an already installed **Extension Manager** or
GNOME **Extensions** preferences tool; when neither is present, it installs one
automatically. SessionSifu's own Shell extension is already bundled, so the
separate `gnome-shell-extensions` collection is not required.

On Ubuntu 24.04, the package now installs without trying to replace GNOME Shell
46. The GTK manager, local encrypted data, update repair and portable-safe
features remain usable there. The bundled top-bar/window integration declares
GNOME Shell 50 and 51 explicitly and therefore stays inactive until the system is on a
compatible GNOME release; SessionSifu never forces a desktop-shell upgrade.

When installing from this checkout, use:

```sh
sudo apt install ./dist/sessionsifu_3.5.38_all.deb
```

After installation:

1. Open **SessionSifu** from the application grid.
2. Select **Install & Enable** on a new installation, or **Update Integration**
   when upgrading an older per-user extension.
3. Log out and back in once when requested. Wayland cannot reload GNOME Shell
   extensions in place.
4. Confirm that the SessionSifu top-bar icon is visible.

### Windows, macOS, KDE and portable GNOME

The 3.5.38 release workflow builds these self-contained portable artifacts:

- `SessionSifu-3.5.38-macos-arm64.zip`;
- `SessionSifu-3.5.38-macos-x64.zip`; and
- `SessionSifu-3.5.38-linux-x64.tar.gz`.

In 3.5.27, the Windows x64 build passed its tests, but its public archive was withheld
because no production Authenticode certificate was available. SessionSifu does
not publish an unsigned Windows archive as an official release. See the
[3.5.27 verification record](docs/RELEASE_3.5.27_VERIFICATION.md) for the exact
public asset inventory and hashes.

Extract the matching archive and launch **SessionSifu**. macOS asks for
Accessibility permission the first time window geometry is inspected. On KDE
Plasma 6, install `kdotool` for native Wayland geometry and virtual-desktop
restoration; X11 can use `wmctrl`. Without those optional compositor helpers,
the portable Linux edition still stores its own sessions but reports
application-only capability rather than pretending that geometry was captured.

## Automatic session history

Automatic saving is enabled by default and creates the first snapshot shortly
after the GNOME integration starts. The default snapshot interval is ten minutes. The
manager offers these choices:

- every 30 seconds;
- every minute;
- every 5 minutes;
- every 10 minutes;
- every 15 minutes; or
- every 30 minutes.

Only the five newest automatic snapshots are retained. A sixth successful save
removes the oldest file. Failed saves do not prune valid history. **Save Now**
can create a snapshot even when continuous saving is switched off.

Automatic history is stored in:

```text
~/.config/sessionsifu/history/
```

Use the **Automatic history** section in the manager to restore a snapshot.

## Workspace capsules

Version 3.5.6 introduces encrypted Workspace Capsules in both desktop
interfaces. Each capsule has an explicit backend and must pass a permission
preflight before launch:

- **Flatpak (recommended on Linux)** accepts an installed application ID or a
  reviewed alias such as `signal`. Each capsule receives separate XDG config,
  data, cache and state roots. Broad host-file grants plus host keyring and
  authentication-agent access are removed for the launch; files remain
  portal-mediated. Offline mode additionally removes network access.
- **Legacy profile separation** manifests remain readable for migration and
  deletion, but launch is blocked because profile switches are not a container
  or OS security boundary. Signal additionally ignores its historical profile
  switch and can attach to the existing host process.
- **Windows Sandbox** exports a reviewable `.wsb` file. Host folders are
  read-only and clipboard, printers, audio/video input and vGPU are disabled.

Capsule manifests are AES-GCM encrypted locally, stored with hashed filenames
and written atomically. Deleting a manifest and deleting its profile data are
separate explicit actions. The exact command-line create/list/review/launch and
export switches are available through `sessionsifu --help`; the full threat
model is in [Sandboxed workspaces](docs/SANDBOXED_WORKSPACES.md).

Choose **Set Up Workspace Capsules…** from the GNOME top-bar or portable tray
menu to open this workflow directly. The capsule view lists saved environments
and monitors applications launched from that window while they remain alive.
The visible form is saved automatically when **Review** or **Launch** is used;
there is no required hidden save step. Common Ubuntu/Debian launcher names are
resolved conservatively: entering `signal` with the Flatpak backend resolves to
the installed `org.signal.Signal` package. Unsupported or uninstalled
applications remain blocked by preflight instead of being launched through a
normal host process.
Supported profile adapters explicitly request a separate process: Firefox uses
`--no-remote` with its capsule profile, Chromium-family browsers and VS
Code/VSCodium combine a new-window request with a capsule-owned data directory,
while Signal is intentionally excluded because that switch stopped being
reliable upstream. Flatpak capsules use their own XDG roots and can therefore
run beside an already-open normal instance without sharing its local identity. Each
capsule name maps to a distinct owner-private profile root; the new instance may
therefore require its own sign-in and first-run setup.

“Clean identity” is local, not a promise of network anonymity. A networked
capsule still uses the host's connection and public address. Select **Require
offline launch** for an enforceable no-network capsule; stronger network
anonymity requires a separately reviewed VPN/Tor or virtual-machine design and
is not silently improvised by SessionSifu.

On Ubuntu, SessionSifu detects the `/usr/bin/firefox` launcher for the strictly
confined Firefox Snap and keeps its capsule profiles below
`~/snap/firefox/common/sessionsifu-profiles/`, where Firefox is permitted to
write. If the same capsule profile is already active, SessionSifu chooses a
separate numbered profile for the new instance instead of colliding with the
existing lock. The explicit **Delete data** action removes these profiles too.
Those applications open as normal native desktop windows: Wayland deliberately
does not allow one client to embed arbitrary windows owned by other clients.
The monitor therefore describes and tracks the workspace without weakening the
compositor boundary.

## Top-bar controls

The SessionSifu top-bar menu provides save, restore and manager shortcuts. Its
**Turn Off SessionSifu** action disables the GNOME Shell integration, stopping
automatic snapshots and removing the top-bar icon. This is reversible: open the
SessionSifu manager from the application grid and select **Enable** to turn the
integration back on.

## Named sessions and login restoration

Arrange the desktop, enter a session name, and select **Save**. Named sessions
appear separately from rolling history and remain until explicitly deleted.

Every restore starts with an application-group preview. Clearing an application
removes it from the execution plan; canceling or confirming an empty selection
launches nothing. SessionSifu processes the accepted groups through one bounded,
paced queue. If an application is already running, matching windows are reused
and their saved workspace, monitor, geometry and supported state are applied
instead of silently skipping that application or opening an unnecessary copy.

The **Restore previous desktop after login** switch is opt-in. When enabled,
SessionSifu waits for the configured startup delay, relaunches missing
applications one at a time and reconstructs the recorded layout after each new
window has had time to initialize. Successful previous-session records are
retired so they cannot build up into duplicate restore bursts; unsuccessful
records stay available for a later attempt. Confirming logout, reboot or
shutdown cancels any restore work still in progress.

On GNOME/Wayland, recovery processes every eligible application group in a
sequential queue. Actual launch requests retain at least eight seconds of
spacing; reused windows avoid that launch gap. Unmatched layouts share a final
retry pass without retiring unresolved records. Starting applications have
up to 30 seconds to expose a running window; a timeout retains their records and
allows other applications to continue. Previous-desktop records are deduplicated
and bounded by the recorded window count (at most 32 per application).
An interrupted attempt briefly pauses automatic recovery for ten minutes and
holds the application that was in flight out of automatic recovery for 24 hours.
Other applications can recover at the next eligible login. Manual recovery can
retry held applications. The manager's **Restore progress** row reports progress,
paused attempts, failures and retained/skipped records.

Use **Restore previous desktop now** in the manager or **Restore Previous
Desktop** in the GNOME top-bar menu when automatic retry protection is paused.
The manual action bypasses only that timer and keeps all normal safety checks.
The complete workflow and platform limits are in the
[session restoration guide](docs/RESTORE_GUIDE.md).

## Persistent window rules

Portable editions can remember a stable placement override for an application.
Open **Window rules**, choose a window from the current desktop, then save either
an app-wide rule or a title-specific rule. On later restores, title-specific
rules take priority; other saved window state remains untouched. Rules are
stored atomically in the owner's SessionSifu data directory and can be removed
from the same screen.

See the [window-rule guide](docs/WINDOW_RULES.md) for command-line examples and
platform limits.

## Updates

The manager's **Check for Updates** button reads `updates/latest.json` from this
repository. A newer Debian package is downloaded only from the SessionSifu
repository on `raw.githubusercontent.com`. Before installing it, the application
verifies:

- the Ed25519 signature over the exact manifest bytes;
- that the manifest version is valid;
- that its issue/expiry window and minimum version are valid;
- that the URL uses HTTPS and belongs to this repository;
- the declared package size;
- a 50 MiB maximum download size; and
- the package SHA-256 digest.

The checksum-verified package is extracted—not registered with `apt` or installed with
`dpkg -i`—and its application, companion Recall engine, desktop entry, autostart
entry, icon, GNOME extension and bundled Czech/English OCR data are installed
below the current user's XDG directories. Supporting files are written first;
`~/.local/bin/sessionsifu` is
atomically switched to the complete user-local application last. No root
privileges or system package manager are used. A logout and login is still
required to load a replaced GNOME Shell extension on Wayland.
The Debian package remains the supported initial installation method because it
provides SessionSifu's runtime dependencies.

The 3.5.38 stable update separates paced app startup from window placement and
retains background-save responsiveness safeguards and
retains distribution security hardening, conservative restore scheduling, paired tiling hardening,
shutdown-record protection, LibreOffice window migration and the 3.5.28
autostart duplicate-launch fix. Its
Ed25519 manifest binds the package URL, version, validity period, byte size and
SHA-256. The historical 3.5.27 tag and its separately built in-app payload are
documented in the release verification record; source pushes alone do not
publish a new signed in-app update.

Portable Windows, macOS and Linux builds can check the repository's latest
GitHub Release and download the matching archive. The archive is bounded and
authenticated against the signed stable inventory and that release's
`SHA256SUMS` before it is saved. SessionSifu
does not silently replace a running application or invoke a system package
manager; signed/notarized in-place portable replacement remains future work.

## Uninstall

For a user-local update, preview with `sessionsifu --remove-user-install --dry-run`,
then use `sessionsifu --remove-user-install`. This moves the program-only files
to a private recoverable backup and disables this extension; it does not remove
sessions, Recall history, preferences or `currentSession/manualRecovery`.
Remove a system package separately using its package manager. Do not expect APT
removal to delete arbitrary files in home directories. Installation ownership,
safe APT handoff and startup-only checks are described in
[distribution security](docs/DISTRIBUTION_SECURITY.md).

## Command line

```sh
sessionsifu --save Work
sessionsifu --restore Work
sessionsifu --list

sessionsifu-portable --save Work
sessionsifu-portable --restore Work
sessionsifu-portable --save-history
sessionsifu-portable --window-rules
sessionsifu-portable --check-update
sessionsifu-portable --diagnostics
```

The command-line client communicates with the GNOME Shell extension over the
user's session D-Bus. The `sessionsifu-portable` client instead selects the
Windows, macOS, KDE or Linux adapter at runtime and can run without GNOME.

## Security

Session files are active restore configuration: they contain executable and
argument information as well as document paths. Restore only sessions created
by your trusted local SessionSifu installation. Do not download, exchange or
restore JSON session files from another person. Version 2.5 launches fallback
commands directly from a bounded argument array and never passes saved session
text through a shell, but restore still intentionally launches the recorded
executable.

The in-app updater verifies an Ed25519 signature using a public key embedded in
the application, then validates channel, validity window, minimum/current
version, repository origin, size and SHA-256. Users upgrading from 2.4 or older
must install 2.5 manually once. The threat model and remediation record are
published in the [security audit](docs/SECURITY_AUDIT.md). Report suspected
vulnerabilities privately through the [security policy](SECURITY.md).

Security-sensitive users should keep Recall screenshots disabled until they
have reviewed the exclusion limitations, use full-disk encryption, keep their
login session locked, and avoid publishing raw SessionSifu JSON or journal
logs. See the complete [local-data and privacy guide](docs/PRIVACY.md).

## Data and privacy

Session data stays on the local computer under `~/.config/sessionsifu/`:

```text
~/.config/sessionsifu/
├── currentSession/   continuously observed current-window state
├── history/          five rolling automatic snapshots
├── sessions/         named sessions and their backups
└── recall/           encrypted optional Recall records and previews
```

Downloaded update packages are cached under
`~/.cache/sessionsifu/updates/`. Checking for updates contacts GitHub; session
files are never uploaded by SessionSifu.

Named and automatic session files are not application-encrypted. Version 2.5 migrates owned,
non-symlinked GNOME storage to `0700` directories and `0600` files. Treat the
account and device as the security boundary, enable device encryption, and do
not place the data directory in a broadly shared or synchronized location.

Portable session files remain local as well:

- Windows: `%APPDATA%\SessionSifu`;
- macOS: `~/Library/Application Support/SessionSifu`;
- Linux: `${XDG_CONFIG_HOME:-~/.config}/sessionsifu-portable`.

### Privacy Recall

Privacy Recall is a feature flag and is **off by default** on every platform.
Nothing is recorded and no Recall storage directory is created until the user
explicitly enables it in the manager. While active, the GNOME top-bar or
portable tray menu displays an active/pause control. While a capture is
actually being saved, the icon gains a temporary recording badge and its menu
status changes to **Privacy Recall: Saving…**.

Version 3.1 records sanitized observable metadata: application identity,
window title, time, workspace/monitor and geometry. Full paths of open files,
screenshots, OCR and related-match ranking are separate opt-ins. It does not capture the
clipboard, keystrokes, microphone, shell history, browser history or private
application memory.
Users can exclude applications and observable website domains, choose retention
and encrypted storage limits, pause for a duration, search by timeline/app/date,
and delete one item, an app, a website, a time range or all history. Search
returns individual window moments rather than one combined result per desktop:
each match identifies the application, exact window title, time and its own
opted-in files. On GNOME, the focused window receives a small ranking boost. Application
exclusions remain enforced during capture and search.

On GNOME, version 3.5.24 saves application metadata across every workspace and
records the total workspace count. Recall retains a bounded in-memory preview
when a window is visible and unobscured, then reuses that preview if the window
is on an inactive workspace at the next snapshot. Cached images display their
original capture time; they are not claimed to be simultaneous fresh captures.
Visit each workspace and bring a window forward once to populate its preview.
Never-seen, excluded or uncapturable windows remain metadata-only. SessionSifu
does not switch workspaces, raise windows or repaint hidden Mutter actors.

The customizable `Ctrl+Alt+Space` default opens a separate, compact search
popup. It remains available for existing history while capture is paused and
can be changed or disabled independently. Ubuntu/GNOME uses the desktop's
native Custom Shortcuts service, Windows uses `RegisterHotKey`, macOS uses an exact Cocoa key-event
match, and KDE/Wayland or general Linux requests user approval through the XDG
GlobalShortcuts portal. SessionSifu does not log arbitrary keystrokes. A
**Browse Recall Snapshots…** top-bar/tray action is available on every edition.

Recall records, OCR and previews are AES-256-GCM encrypted, bounded and written
atomically. GNOME prefers the operating-system credential store for the vault
key. A clearly reported `0600` fallback key is used only when no credential
backend is available. Search builds its SQLite FTS5 index in memory, so no
plaintext persistent search database is created:

- GNOME full integration: `~/.config/sessionsifu/recall/`;
- portable editions: the platform-specific SessionSifu data directory listed
  above, under `recall/`.

The decrypted record cache and FTS index are bounded and process-local. They
are invalidated when a record is added, changed or removed and disappear when
SessionSifu exits. Search requests run on a worker thread; rapid typing keeps
only the newest pending request. The browser initially renders 24 matches,
Compact mode loads no thumbnails, and Visual mode loads one downscaled preview
per visible result. Use **Load 24 more results** to expand the list. Optional
semantic search similarly caches document vectors only in memory and recomputes
vectors for changed records. See the [performance notes](docs/PERFORMANCE.md)
for the benchmark and test boundaries.

SessionSifu never uploads Recall data. Every edition can optionally store
private, downscaled JPEG previews for the desktop and each eligible open
window; GNOME also records each connected display. Preview capture is off by
default and is skipped while the session is locked. When a user-excluded
application is visible, SessionSifu omits that application and suppresses the
shared display overview, but continues saving independently rendered previews
of eligible applications. Snapshot cards provide a window-first gallery
with Previous/Next navigation through every independently captured window and
then each display overview. After an app, title, screenshot-text or opted-in
file keyword matches, the result shows the exact matching window image. For
new OCR-enabled captures, matching words are highlighted directly on the
screenshot and remain highlighted in the window gallery. A
display crop remains a compatibility fallback for old records or platforms
that cannot capture a particular minimized/unmapped window. The result
can reopen that window's observable file or URL with its recorded application
where supported. Portable Windows, macOS, KDE and Linux builds first request a
native window image and use their bounded screen image as a fallback.
GNOME limits a capture to 64 window previews, 960 pixels on the longest edge at
JPEG quality 65; display previews remain capped at 1,280 pixels and quality 70.
Unchanged complete GNOME captures are deduplicated. Optional local OCR uses
Tesseract sparse-text TSV mode, rejects low-confidence noise, retains bounded
word coordinates inside the encrypted record, is tied to each window and feeds
ranked Window image text, Text, File, Application and Related result classes. Exact FTS5
search is supplemented by a bounded in-memory prefix/typo fallback over recent
OCR when recognition differs slightly from the visible word. Related ranking
is deliberately lightweight and local; it does not contact a model service.

Changing the excluded-app or observable website list deletes affected encrypted
records, including their searchable text and screenshot previews. Pixels
captured before a new exclusion cannot be reliably redacted after the fact.

SessionSifu excludes its own windows from searchable Recall metadata to avoid
recursive results. That built-in self-exclusion does not prevent display
previews while the manager or Recall browser is visible. A user-added privacy
exclusion suppresses the shared display preview without disabling safe
per-window capture.

Recall capture is designed to stay out of the desktop's critical path. GNOME
performs one asynchronous desktop grab and bounded compositor-native window
surface captures, then uses a separate unprivileged process for resizing, JPEG
encoding, OCR and encryption. Metadata writes start immediately and history
summaries are cached. If preview encoding is still busy at the next capture,
SessionSifu preserves the metadata snapshot and skips only that preview.

### Energy-aware operation

Version 3.5.26 reads the operating system's battery and power-profile state and
automatically reduces background work without changing retention or deleting
history. Automatic session snapshots use at least a 15-minute interval on
battery and skip unchanged desktop state. Recall uses at least 15 minutes on
battery, 30 minutes at 20% charge or below, and pauses new moments at 10% or
below. Screenshots stop at 20% or below and in power-saver mode; local OCR is
deferred while on battery or in power-saver mode.

When AC power returns, SessionSifu reindexes at most one newest power-deferred
Recall moment in a bounded background job. GNOME also rate-limits preview-cache
passes and captures only the windows affected by a focus change. Portable builds
use coarse timers, lower preview quality in energy-saving states and stop polling
the capsule view while it is hidden. Manual saves remain available regardless of
the automatic scheduling policy.

Because saved launch commands, open-file paths and window titles may contain
sensitive information, protect backups of the SessionSifu configuration
directory as you would other personal application data.

## Troubleshooting

If the manager reports that `sessionsifu@local` does not exist, or the top-bar
icon is absent after an upgrade, open SessionSifu and select **Install & Enable**
or **Update Integration**, then log out and back in. A per-user extension takes
precedence over the system copy, so SessionSifu explicitly upgrades that copy.

See [docs/TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md) for diagnostic commands
and recovery steps.

## Build and test

Run:

```sh
./packaging/build-deb.sh
```

The build validates Python and JavaScript syntax, desktop entries, JSON, the
GSettings schema, D-Bus declarations, update parsing and static integration
requirements. It produces:

```text
dist/sessionsifu_3.5.38_all.deb
updates/latest.json
updates/latest.json.sig
```

The update package, manifest and Ed25519 signature are committed together. A
release build signs only when `SESSIONSIFU_UPDATE_SIGNING_KEY` points to the
offline private key; contributor builds never need that key.

For development and release details, see [CONTRIBUTING.md](CONTRIBUTING.md).
For component boundaries, see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
Maintainers must follow the [release signing and recovery guide](docs/RELEASE_SECURITY.md).

Portable core tests can be run without a graphical desktop:

```sh
python3 tests/test_portable.py
```

`.github/workflows/release.yml` repeats them on Ubuntu, Windows, Apple silicon
and Intel macOS, then builds up to four portable bundles and the GNOME Debian
package. A pushed `vX.Y.Z` tag publishes only eligible artifacts, plus the SPDX
SBOM, build provenance and `SHA256SUMS`; an unsigned Windows bundle is withheld.
Ordinary pushes and pull requests build and retain test artifacts only.

## Roadmap

The modernized [SessionSifu roadmap](ROADMAP.md) separates the shipped 3.5.6
foundation from the next reliability priorities, workspace-capsule phases and
longer-term research. The companion
[sandboxed-workspace study](docs/SANDBOXED_WORKSPACES.md) evaluates Flatpak and
portals, Windows Sandbox/AppContainer, macOS virtualization, separate
application profiles and container-based developer workspaces. It distinguishes
convenient profile separation from an OS-enforced security boundary and records
testable fail-closed requirements.

## Community and development

SessionSifu is publicly readable and developed in the open. Direct repository
writes remain restricted to maintainers, while everyone is welcome to
participate through issues, comments, forks and pull requests. Testers on
Ubuntu/GNOME, KDE Plasma, Windows and macOS are especially welcome.

- [Report a bug](https://github.com/tpluharik/SessionSifu/issues/new?template=bug_report.yml)
- [Suggest a feature](https://github.com/tpluharik/SessionSifu/issues/new?template=feature_request.yml)
- [Contribution guide](CONTRIBUTING.md)
- [Code of conduct](CODE_OF_CONDUCT.md)
- [Security policy and private reporting](SECURITY.md)
- [Code signing policy](CODE_SIGNING_POLICY.md)
- [Security audit and remediation plan](docs/SECURITY_AUDIT.md)
- [Privacy and local-data guide](docs/PRIVACY.md)
- [Recall workflow guide](docs/RECALL_GUIDE.md)
- [Session restoration guide](docs/RESTORE_GUIDE.md)
- [Recall research and product decisions](docs/RECALL_RESEARCH.md)
- [Competitive feature analysis](docs/COMPETITIVE_ANALYSIS.md)
- [Publishing and distribution](docs/PUBLISHING.md)
- [Documentation index](docs/README.md)

The current 3.5.38 release includes verified Czech and English fast Tesseract
models in the Debian package, signed in-app update and portable artifacts. Mixed
Czech/English desktop text therefore works without installing a separate
language package, while recognition stays completely local. Recall search is
debounced and presents one clear result per row; **Open** and **View
screenshots** stay visible while copy and deletion commands are grouped under
**More**. A matched result can browse every captured window from that saved
moment, with the matching window and OCR highlights shown first. When Mutter cannot render
an inactive or minimized surface, SessionSifu shows an unavailable preview
instead of presenting pixels cropped from an unrelated foreground window.
Window-level privacy, bounded capture and exclusion rules remain intact.
Compatibility claims are added only
after hands-on testing; reports from configurations not listed in the table are
useful, but are treated as best-effort until support is documented here.

SessionSifu stores session state locally and does not include telemetry. New
contributions must preserve that privacy model, avoid blocking GNOME Shell's
main loop and keep all Mutter window operations guarded against windows that
close or become unmanaged during restoration.

## Origin and license

SessionSifu is a GPL-3.0 derivative of Another Window Session Manager. Original
copyright remains with its authors and contributors. See [NOTICE](NOTICE) for
the audited upstream revision and attribution. Smart Auto Move NG was evaluated
as an alternative foundation, but its source code is not included.
