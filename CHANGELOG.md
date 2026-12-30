# Changelog

All notable SessionSifu changes are documented here.

## 3.5.38

- Backport Pillow's merged ImageMath integer overflow fix to the pinned 13.0.0
  math extension only. Preserve all wheel codecs/core files; verify source hashes,
  native corner cases and frozen bundle bytes. Retain raw dependency findings
  alongside fail-closed evidence of this single downstream fix; all unrelated
  advisories and auditor/build-tool audit failures remain release-blocking.
- Start GNOME restore applications in a paced launch phase before arranging
  windows. A slow app's readiness wait no longer delays subsequent launches.
- Reconcile ready windows serially with independent readiness/layout deadlines;
  defer shown/title/first-frame placement during startup, including reused apps.
- Preserve the eight-second native launch floor, window settling, compositor
  serialization, crash checkpoints, LibreOffice request deduplication and all
  historical/manual recovery bytes. Unmatched records are never retired merely
  because their launch request was accepted.
- Add simulated launch/layout ordering, slow-app isolation, legacy child-PID
  mapping, callback gating, cancellation and recovery regressions. Real desktop
  latency and long-term GNOME stability remain unmeasured; no Shell restart or
  automatic live restore is performed by this update.

## 3.5.37

- Remove the synchronous global settings flush from the window-created handler;
  filter non-restorable infrastructure before mapping, tracking or queueing.
- Serialize background window-save batches and coalesce changes arriving during
  writes. Keep cancellation tokens batch-owned, release completed references,
  and prevent late completions from restarting a disabled tracker.
- Discover argv document candidates without synchronous filesystem probes during
  background capture. Restore-time validation, durable retry checkpoints,
  LibreOffice ownership and all historical/manual recovery data remain intact.
- Add a 10,000-event responsiveness regression and retain the existing recovery,
  compositor, layout, security and package test gates. These changes address
  blocking risks, not a proven root cause of the reported GNOME 51 hang.

## 3.5.36

- Upgrade Pillow to 13.0.0, cryptography to 50.0.2 and setuptools to 84.1.0;
  regenerate platform-aware runtime/build hash locks without changing vault keys,
  archive formats, capture scheduling or restore behavior.
- Restrict Recall decoding to screenshot formats and explicit pixel/memory bounds.
  Run historical/imported OCR preparation in a disposable, time-limited process;
  preserve original preview bytes and existing OCR when preparation is refused.
- Generate complete dependency-audit inputs from package metadata, reject drift,
  and gate releases on cross-platform vulnerability audits of resolved locks.
- Add image-boundary, old-record recovery and dependency-coverage regressions.
  Snap credential repair and feed-expiry automation are not part of this release.

## 3.5.35

- Record installation ownership and reconcile APT-backed user copies once at
  startup. Preserve standalone/legacy installations and all personal recovery
  data. Add dry-run and recoverable program-only user uninstall with rollback.
- Authenticate external Recall capture/list/delete callers asynchronously,
  with bounded concurrency/rate limits and teardown-safe pending requests.
- Redact recognized command credentials after document ownership resolution;
  never replay redacted commands. Preserve original historical recovery bytes.
- Isolate Windows service signing and Snap publishing from untrusted builds;
  remove exportable PFX fallback, hash-lock release dependencies and disable
  persisted checkout credentials. Add exact per-platform inventories and OIDC
  artifact attestations, with accurate signing/confinement disclosures.
- Use one authoritative CI Debian artifact across release/in-app channels;
  retain a legacy feed bridge, add signed portable inventories and accept the
  known legacy checksum prefix. Separate signing from tests/builds and support
  manifest renewal without rebuilding or weakening expiry checks.
- Remove the unused bundled uinput-rule template and archive only expired
  legacy update payloads after a rollback grace interval; keep Git history.
- Add isolated ownership, rollback, privacy, caller, signature, URL, document
  and release-policy regressions. Capture timers, worker limits, compositor
  serialization, layout guards and conservative restore pacing are unchanged.

## 3.5.34

- Support Ubuntu 26.10 / GNOME Shell 51 alongside GNOME 50; replace removed St
  widget `vertical` properties with explicit Clutter orientations.
- Read GNOME's actual extension state, distinguishing incompatible/error states
  from the independent enabled preference. Require a live API check before
  reporting a successful activation. Distinguish installed compatibility fixes
  awaiting login from genuinely unsupported versions; do not invoke GNOME's
  deprecated metadata reload method or bypass version validation.
- Add regression coverage for OUT OF DATE with Enabled: Yes, error states,
  fallback command localization/timeouts and unverified enable requests.

## 3.5.33

- Capture LibreOffice documents per window instead of replaying the shared
  process's historical launch arguments or every descriptor in each window.
  Ambiguous/missing documents remain available for manual review.
- Track capture generations and persist hashed manual-only/replay dispositions.
  Preserve private original-byte copies under `currentSession/manualRecovery`;
  superseded records cannot resurface after newer records are consumed.
- Deduplicate document requests across queues and LibreOffice launchers, check
  confirmed live document ownership, and avoid duplicate blank suite windows.
  Accepted document requests and unfinished layouts have separate recovery state.
- Reconcile deferred close/class-migration cleanup only for unchanged, no-longer-
  current records. Cancel closing-window saves and protect late completions.
- Preserve explicit, non-consuming recovery of historical records, including
  manual fallback for malformed replay metadata. Never purge old archives on login.
- Add real-module/fake-file regressions for repeated logins, capture ownership,
  suite requests, archive preservation, failed opens, close races and shutdown.
  No native desktop restore or stability claim is implied by these tests.

## 3.5.32

- Recheck restore validity and window lifetime after asynchronous monitor and
  geometry waits; cancelled or superseded work cannot continue moving windows.
- Preserve the minimum 500 ms unmaximize settle delay, then require observed
  unmaximization before resizing. Abort after two seconds without retiring the
  unresolved record instead of forcing geometry onto a still-maximized window.
- Pause layout and paired tiling/raising for one second after the last monitor
  change. Invalidate queued and in-flight layout generations on hotplug or
  shutdown without pausing application launches or adding an idle polling timer.
- Add isolated real-module/fake-window regressions to the Debian build gate.
  These safeguards are not attribution of the 8 October session-wide logouts
  and do not establish native Wayland stability.

## 3.5.31

- Group named-session records by application and register expected windows
  before processing the group; reuse running apps without a per-window
  eight-second launch delay. Actual launches, including additional documents,
  retain at least eight seconds of spacing and any larger configured interval.
- Wake readiness waits on application/window/title signals, with the existing
  polling fallback and unchanged window-settle/native-operation guards.
- Defer unmatched layouts to one bounded final reconciliation pass instead of
  blocking each record for ten seconds. Unresolved records remain available;
  successful late layouts retire only unchanged previous-session records.
- Prepare previous-session files with at most four asynchronous reads and use
  a transient exact-title/class index for window matching. Native operations
  and application startup remain serial; no live-desktop speedup is claimed.

## 3.5.30

- Validate paired tiling geometry against current work areas and reject crossed,
  non-positive, non-finite and overflowing dimensions before native operations.
- Serialize paired resizing and raising with other compositor work; coalesce
  resize bursts and prevent recursive raised/size-changed signal feedback.
- Recheck both window lifetimes, workspace/monitor membership and current pair
  identity before execution. Cancel stale work on unmanaging, re-pairing, grab
  completion, shutdown or extension disable/re-enable.
- Add isolated tiling fault-injection regressions to the mandatory build checks.
- Publish the Ed25519-signed GNOME in-app update and versioned release assets.

## 3.5.29

- Preserve previous-desktop records during confirmed logout, reboot and power
  off, including logind shutdown requests; cancel pending tracking saves.
- Register cleanup handlers once per window, migrate its record after WM_CLASS
  changes, and delete only that window's record when it closes.
- Deduplicate native window identities across changing titles/classes; match
  LibreOffice document titles across Start Center/Calc/Impress transitions and
  wait up to ten seconds for delayed layout readiness.
- Defer automatic history snapshots during restoration and shutdown so partial
  desktops do not displace useful recovery snapshots.
- Publish the Ed25519-signed GNOME update, including the 3.5.28 autostart fix.

## 3.5.28

- Prevent duplicate application launches during login restore by detecting
  enabled XDG autostart entries before the automatic restore queue runs.
- Match both desktop-file identities and application-specific executables while
  avoiding broad suppression of shared runtimes such as Python or Electron.
- Keep explicit manual restoration available for autostart-managed applications
  and add regression coverage for the automatic/manual boundary.

## 3.5.27

- Reframe the product around three connected jobs: Save a desktop session,
  Resume applications and placement, and Find past visual context locally.
- Add persistent, owner-private portable window rules with app-wide and
  title-specific placement overrides for monitor, workspace and geometry.
- Add portable update discovery and download commands plus an in-app update
  action. Downloads are selected for the active platform, bounded, and verified
  against the release SHA-256 manifest before becoming visible.
- Expand browser and editor recognition for LibreWolf, Floorp, Opera, Arc,
  RubyMine, Sublime Text, Zed, Kate, Notepad++, Typora and TeXstudio.
- Add a synthetic, reproducible work-continuity benchmark that uses no desktop
  or Recall data, along with SPDX SBOM and build-provenance release evidence.
- Replace the partial Recall clip with a complete Save · Resume · Find product
  demonstration and document the new workflows and competitive position.
- Reconcile the documentation with the verified public release: record the
  exact 3.5.27 asset hashes and signed in-app update, and clarify that unsigned
  Windows and Chocolatey artifacts were intentionally withheld.

## 3.5.26

- Add an adaptive power policy for GNOME and portable builds. Automatic
  snapshots and Recall slow down on battery, visual capture stops on low-power
  states, critical charge pauses Recall, and power-deferred OCR resumes in one
  bounded background job after AC power returns.
- Rate-limit GNOME workspace preview caching, capture only focus-affected
  windows, reuse fresh cache entries before compositor work, and reuse encrypted
  OCR metadata for individually unchanged images.
- Skip unchanged rolling session snapshots, use coarse portable timers, and
  avoid capsule polling or UI reconstruction while the relevant view is hidden
  or unchanged.

## 3.5.25

- Add disabled-by-default readiness for the provisional
  `xx_session_manager_v1` Wayland session-management protocol to portable Linux
  adapters. Runtime discovery requires an explicit feature flag, a Wayland
  session, a bounded registry probe and a compatible advertised version.
- Store validated, bounded and versioned protocol metadata in portable session
  records. Only windows explicitly claimed by a cooperating application may be
  delegated to the protocol.
- Make protocol delegation and legacy geometry restoration mutually exclusive,
  preventing `wmctrl` from also moving a delegated window. Unsupported,
  malformed or unavailable protocol states fail closed to the established
  GNOME/KDE adapter behavior.
- Add capability diagnostics, a per-run command-line feature flag, regression
  tests and explicit protocol limitations to the roadmap, restore guide and
  architecture documentation.

## 3.5.24

- Preserve Recall key identity across credential-store outages; serialize key
  initialization and retain legacy formats. Existing vaults never get a silent
  replacement key. Keep repair reachable when old updaters omit support modules.
- Skip individually damaged records without changing ciphertext and complete
  search workers after unexpected failures.
- Restore portable application groups serially with readiness checks, running
  instance reuse, combined document requests and per-window outcomes. Retry only
  unfinished work; fix KDE partial-batch fallback and macOS window reuse.
- Move portable restore, OCR reindex, local answers and screenshot/filmstrip
  loading to bounded workers; support cancellation and discard stale previews.
- Capture/compress one portable screenshot at a time with byte budgets and
  backpressure, preserving selected quality and reporting missing images.
- Update memory-only FTS rows incrementally and cache compact search metadata
  separately from full OCR coordinates.
- Make GNOME preview staging and session reads asynchronous. Add a queue
  watchdog that never releases native ownership before the real callback.
- Preserve GNOME safety pacing and browser-owned recovery. Add fault-injection
  and offscreen GUI regressions; document remaining native-platform validation.

## 3.5.23

- On GNOME, let recognized browsers restore their own tabs and local documents.
  Do not pass saved PDF/HTML or other files back to browsers, including files in
  older snapshots. Browser detection uses desktop categories, IDs and executable
  names, not window titles. Normal editor document reopening is unchanged.
- Reuse STARTING apps even before they appear in GNOME's running-app list.
  Reused launches no longer produce misleading additional-launch log messages.
- Keep browser window placement and saved records; do not alter Firefox profiles,
  history, tab recovery preferences, or capsule launch behavior.
- Add behavioral tests for one browser launch, no browser document replay,
  STARTING reuse, and normal document editor deduplication.

## 3.5.22

- Suspend native Recall captures throughout restoration, including readiness
  waits, and resume workspace preview caching after a 2.5-second settle period.
  Invalidate pending captures when restoration or display topology changes;
  preserve native callback ownership of any screenshot already in flight.
- Reject destroyed compositor actors before layout calls. Use the current
  workspace for launch contexts when a saved workspace no longer exists;
  retain normal subsequent workspace recreation and layout restoration.
- Put command-fallback launches through the shared compositor queue too.
- Block late Recall saves and panel reconstruction during shutdown/disable.
- Add behavioral lifecycle and launch-boundary regressions. The September 6
  core dump confirms a native GNOME Shell teardown segfault; its initiating
  shutdown and the accompanying AMD driver fault remain unproven. This is
  targeted safety hardening, not a claimed fix to Mutter or the kernel.

## 3.5.21

- Count readiness and layout time toward inter-entry restore pacing instead of
  appending the full pause afterward. Keep the eight-second launch pacing floor,
  fixed compositor-settle waits, user-configured intervals and shared queue.
- Skip a duplicate settle wait for an existing window whose layout was applied.
- Replace the Recall-only static panel dot with GNOME's native animated spinner.
  A separate restore activity lifetime covers planning, launching, waiting and
  layout through completion/failure, with progress in the menu and accessible
  label. Show the indicator during restoration even when normally hidden.

## 3.5.20

- Serialize SessionSifu's GNOME launch requests, window-layout mutations and
  native Recall screenshot operations through one shared queue. Previously,
  separate indicator/restorer queues could overlap with each other and capture.
- Wait for RUNNING application state in delayed window callbacks; invalidate
  callbacks after launch timeouts, queue completion, cancellation and disable.
- Apply pending layouts before retiring previous-session records. Merely being
  on the target workspace, or catching a layout exception, is no longer success.
  Require monitor transfers to reach the intended monitor before resizing.
- Avoid redundant workspace moves and assigning one saved record to multiple
  live windows. Gate compositor access before extension teardown.
- Recheck Recall privacy conditions after waiting for the shared queue and after
  capture. Keep normal restoration, document reopening and Recall enabled.
- Add behavioral concurrency, cancellation and record-retention regressions.
  These address confirmed code races; the initiating cause of the reported
  GNOME shutdown and subsequent AMD driver warning is not conclusively identified.

## 3.5.19

- Restore all eligible application groups in a single paced queue instead of
  silently ending after four applications or truncating the desktop to 32 records.
  Preserve historical per-app count validation and compositor safety pacing.
- Replace the day-long global block with a ten-minute rapid-retry pause and a
  separate 24-hour automatic hold for the application in flight at interruption.
  Legacy previous-day timestamps no longer block the next day's recovery.
- Wait up to 30 seconds for a launched application to expose a running window;
  retain timed-out records and continue with other apps. Keep STARTING mappings
  for delayed window placement.
- Prevent overlapping restore queues, cancel pending work on integration disable,
  and preserve unavailable records and files updated during restoration.
- Show restore progress and incomplete/paused results in the control panel.
- Add behavioral regression coverage for full queues, interruption protection,
  manual recovery, launch deadlines, overlapping requests and record retention.

## 3.5.18

- Fixed another GNOME 50/Wayland crash path observed in live Shell logs when
  automatic login restoration touched half-mapped windows whose applications
  were still in the `STARTING` state. Such windows now wait for the existing
  shown/title settle callbacks; immediate layout changes are reserved for
  stable `RUNNING` applications.
- Reduced one automatic login batch to four applications and two windows per
  application, with eight seconds between application groups and 750
  milliseconds between window mutations. Named/manual restore remains
  available for larger explicitly reviewed layouts.
- Changed the automatic restore timestamp into a completion marker. A complete
  restore clears it; a Shell interruption leaves it set and blocks another
  automatic attempt for 24 hours, preventing repeated black-screen loops while
  keeping manual recovery available.
- Reduced the pre-plan previous-session ceiling from 64 to 32 records and added
  regression assertions for every new compositor-safety bound.
- Included the new session restoration guide in Debian and signed in-app update
  packages.

## 3.5.17

- Fixed saved-session restoration silently skipping applications that were
  already running. SessionSifu now applies the saved workspace, monitor,
  geometry and window state to matching existing windows.
- Replaced overlapping timer callbacks with an awaited, paced restore queue so
  one slow application cannot create concurrent restore work in GNOME Shell.
- Added **Restore previous desktop now** to the manager and
  **Restore Previous Desktop** to the top-bar menu. Manual recovery bypasses
  only the automatic crash-loop timer; all application and compositor safety
  checks remain active.
- Automatic login restoration now retires successfully handled records. This
  prevents old duplicates from accumulating into large restore bursts on later
  logins while retaining records that could not be restored.

## 3.5.16

- Replaced free-form capsule application entry in the GNOME and portable
  managers with a refreshable catalog of installed applications that have an
  enforceable isolation backend.
- Added automatic application-profile selection for communications, browsers,
  development tools, document tools and generic Flatpaks. The selected profile
  is stored in the encrypted capsule manifest and exposed by preflight.
- Made those profiles functional: all selected apps receive a private home and
  XDG tree, Firefox receives a separate browser profile, Chromium-family apps
  receive a separate user-data directory, and VS Code/VSCodium receive separate
  user data and extension directories. Signal intentionally uses only its clean
  XDG identity because its current build rejects the former profile switch.
- Kept multi-application capsules by allowing catalog entries to be added to a
  read-only selection, with a separate clear action. Existing capsule manifests
  remain readable and retain their application selections.
- Excluded ordinary host executables from the catalog so selecting an app can
  never silently downgrade a Linux capsule to an uncontained process.

## 3.5.15

- Fixed Signal capsules opening or focusing the already-running host Signal
  process. Current Signal releases no longer honor the historical
  `--user-data-dir` switch, so that profile adapter now fails closed.
- Made an installed Flatpak the recommended Linux capsule backend and added
  reviewed aliases including `signal` → `org.signal.Signal`.
- Disabled launch for every legacy profile-only capsule because profile flags
  are not an OS container boundary. Existing manifests remain readable for
  review, migration and explicit data deletion.
- Added capsule-specific XDG config, data, cache and state roots to every
  Flatpak capsule so it starts with an identity separate from the ordinary
  Flatpak installation and from other capsule names.
- Reset inherited broad host-filesystem access and remove host keyring, SSH
  agent and GPG agent access for Flatpak capsule launches. Portal-mediated
  file selection and the package's remaining declared permissions stay visible
  in preflight.
- Made the interface and documentation explicit that local identity separation
  is not network anonymity. **Offline** remains the enforceable no-network
  option; unsupported or uninstalled applications are blocked without an
  unsandboxed fallback.
- Extended **Delete capsule data** to remove the capsule-owned Flatpak config,
  data and cache trees as well as legacy profile data.

## 3.5.14

- Fixed Firefox profile capsules on Ubuntu installations where `/usr/bin/firefox`
  launches the strictly confined Firefox Snap. Capsule profiles now use
  Firefox's accessible persistent Snap data area instead of the hidden
  SessionSifu configuration tree that the browser cannot read or write.
- Changed Firefox launches to the documented `--no-remote --profile` form.
- Added lock-aware profile selection: launching a capsule again while its
  Firefox, Chromium-family, Signal or editor profile is active selects a
  separate numbered profile instead of showing an already-running error.
- Extended explicit **Delete data** to remove both traditional capsule profiles
  and Firefox Snap capsule profiles, including numbered instances.
- Added cross-platform regression coverage for Snap launcher detection,
  accessible profile placement, active-profile fallback and cleanup.

## 3.5.13

- Made every supported profile capsule request an independent application
  instance even when the same application is already running normally.
- Added Firefox `-no-remote` profile launches and explicit new-window plus
  separate-data-directory launches for Chromium-family browsers, VS Code and
  VSCodium. Signal continues to use its capsule-owned Electron data directory.
- Kept capsule profile roots distinct by capsule name so multiple environments
  cannot silently attach to or reuse each other's processes.
- Exposed the independent-instance promise in preflight and clarified that
  profile separation remains a convenience boundary, not a security sandbox.

## 3.5.12

- Fixed the capsule form appearing to do nothing when **Review** or **Launch**
  was pressed before a separate **Save** action. Both actions now persist and
  validate the visible form first.
- Added the familiar `signal` application name as a reviewed alias for the
  Ubuntu/Debian `signal-desktop` executable and launch it with capsule-owned
  Electron profile data.
- Made capsule success and error details visible directly beside the action
  buttons, rather than only in the page-top banner that may be outside the
  scrolled viewport.
- Applied the same save-before-review/launch workflow to the portable manager.

## 3.5.11

- Added **Set Up Workspace Capsules…** to both the GNOME top-bar menu and the
  Windows/macOS/Linux portable tray menu.
- Made the tray action open the capsule setup view directly, including saved
  environment selection, preflight review and launch controls.
- Added a live, periodically refreshed list of applications launched from the
  capsule window, including capsule name, backend, security boundary and PID.
- Kept child-process monitoring scoped to applications launched by the current
  SessionSifu manager. It does not enumerate unrelated host applications.
- Documented the Wayland boundary: capsule applications use their normal native
  windows because compositors do not permit embedding arbitrary foreign client
  surfaces inside the SessionSifu window.

## 3.5.10

- Made Ubuntu 24.04 package validation derive the release version from project
  metadata, removing the stale artifact filename that blocked the 3.5.9 tagged
  GitHub Release after all package tests had passed.

## 3.5.9

- Serialized and paced every restored GNOME window so newly mapping clients no
  longer issue concurrent monitor, geometry and workspace mutations to Mutter.
- Bounded automatic recovery using the newest saved window count (at most four
  windows per application and eight applications) instead of treating stale
  title variants from interrupted sessions as separate open windows.
- Added a ten-minute automatic-restore crash-loop guard. Manual restores remain
  available while repeated login recovery is paused.
- Removed focus activation and duplicate state changes during workspace moves,
  skipped geometry changes for fullscreen/maximized or immovable windows, and
  replaced cached monitor-index work-area lookups with the window's current
  monitor work area.
- Clamped restored geometry into the live work area and made it a unit-tested
  pure safety boundary.
- Rejected logout, reboot, power-off and user-session termination commands from
  automatic recovery.

## 3.5.8

- Added GNOME multi-workspace Recall coverage using a bounded, process-memory
  cache of previously visible window previews. Workspace/focus changes refresh
  the cache after settling; snapshots reuse it for inactive or obscured windows.
- Kept capture serialized and compositor-safe: no workspace switching, window
  activation or off-workspace actor repainting. Overlapped screen regions are
  rejected so another application's pixels are not mislabeled or cached.
- Preserved each cached image's original capture time through encryption and
  search, with explicit cached-preview labels and completeness diagnostics.
- Limited the ephemeral cache to 64 previews / 64 MiB, cleared it on extension
  startup/shutdown and privacy-policy changes, and retained no persistent
  plaintext cache. Native screenshot staging uses private runtime files.
- Saved the total workspace count in named and automatic session snapshots.
- Added cache, occlusion, provenance and workspace-count regression coverage.

## 3.5.7

- Fixed the GNOME integration health check reporting version 3.5.5 while the
  installed extension metadata and manager were version 3.5.6.
- Made the live D-Bus version derive from the extension metadata instead of a
  separately maintained hard-coded string.
- Added a release regression check that rejects a disconnected integration
  version source before packaging.

## 3.5.6

- Added encrypted Workspace Capsules with explicit profile, Flatpak and
  Windows Sandbox backends, fail-closed permission preflight, structured
  no-shell launches, read-only Windows mappings and separate profile deletion.
- Added capsule controls to both the GNOME GTK manager and cross-platform Qt
  app, plus command-line create/list/review/launch/delete/export workflows.
- Made the Debian package installable on Ubuntu 24.04/GNOME 46 by changing
  GNOME Shell 50 from a hard dependency to a recommendation. Full Shell
  integration still activates only on GNOME 50; manager and portable-safe
  functions remain available on older desktops.
- Declared the GNOME settings-daemon schemas used by the global shortcut as an
  explicit package dependency, including for minimal Ubuntu 24.04 installations.
- Included the capsule module in system packages and atomic user-local updates,
  with compatibility repair detection for older partial updater payloads.

## 3.5.5

- Added an alternative Debian dependency on Extension Manager or GNOME's
  Extensions preferences tool. APT now keeps an already installed compatible
  manager and installs one only when neither is present.
- Kept the SessionSifu Shell extension bundled with the application package;
  the additional manager provides a standard GNOME interface for inspecting,
  enabling and disabling it.

## 3.5.4

- Moved portable Recall preparation, image compression, OCR, encryption and
  pruning off the interface thread while keeping compositor-owned pixel grabs
  on the native GUI thread.
- Rejected unchanged GNOME captures before OCR, reused encrypted OCR for
  byte-identical portable images and capped OCR to two workers per capture.
- Reused one process snapshot per PID, traversed Linux accessibility data once
  per capture and replaced KDE's per-window KWin discovery/restore loop with a
  bounded batched request plus compatibility fallback.
- Replaced GNOME's permanent 500 ms window-tracking timer with event-driven,
  one-shot debouncing and guarded duplicate signal connections.
- Cached immutable Recall record inventories and file checks, pruned storage in
  one pass, bounded FTS candidates, selected top results before building heavy
  targets/highlights, and decoded thumbnails in two-worker LRU pipelines.
- Derived the Windows release archive version from package metadata instead of
  a stale hard-coded workflow value.

## 3.5.3

- Stopped previous-session and automatic named-session restoration from
  relaunching command-only processes, GNOME Shell/session helpers, hidden
  desktop services or SessionSifu itself.
- Grouped automatic restoration by visible desktop application, retained at
  most eight windows per app and twelve apps per login, and increased pacing
  between application groups to three seconds.
- Excluded desktop, dock, menu, notification and drag actors from future saved
  sessions, preventing Desktop Icons NG's internal `gjs` process from entering
  the restore queue.
- Made window-tracker and tiling signal teardown idempotent when GNOME has
  already disposed display/window objects during a compositor restart.

## 3.5.2

- Published the Wayland restore pacing, Recall capture and extension teardown
  stability corrections as a distinct patch release.

## 3.5.1

- Prevented Wayland compositor overload during previous-session restoration by
  collapsing indistinguishable stale window records, retaining at most the 64
  newest distinct windows per login and pacing every application launch.
- Replaced direct, concurrent painting of live Mutter window actors with
  serialized GNOME screenshot-area capture for mapped, visible windows. Recall
  now yields between captures and enforces a four-second per-pass budget.
- Made extension disable and Shell shutdown cancel-safe: delayed session-list
  updates and window callbacks no longer access disposed panel actors or a
  destroyed move-session controller.

## 3.5.0

- Reused a bounded, memory-only decrypted-record cache and FTS5 index across
  Recall queries instead of decrypting and reindexing the full vault for every
  keystroke. Record changes invalidate the index automatically.
- Replaced repeated fuzzy scans of raw OCR with a bounded token dictionary and
  length-aware typo matching, while preserving single-word prefix search.
- Cached optional semantic document vectors in memory so subsequent queries
  encode only the new query and changed documents.
- Moved GTK and Qt Recall retrieval off the UI thread, discarded stale query
  generations, and kept only the newest pending query during rapid typing.
- Limited initial rendering to 24 results with explicit incremental loading;
  Compact mode avoids screenshot decryption, and Visual mode decodes only one
  bounded thumbnail per visible result.
- Added cross-worker cache/index regressions, semantic-cache coverage and
  documented performance, privacy and invalidation boundaries.
- Made tagged releases withhold unsigned Windows/Chocolatey assets while
  allowing verified GNOME, Linux and macOS artifacts to publish during the
  external SignPath approval wait.

## 3.4.1

- Fixed a legacy user-updater compatibility failure that could activate the
  3.4.0 launcher without its new restore-journal module. The control panel,
  session restore and Recall finalization now remain bootable when upgrading
  through the older two-file update path.
- Kept the crash-safe, owner-private restore journal in the legacy updater's
  core payload and added package-level regression coverage that deliberately
  removes the newer support modules before launching SessionSifu.
- Preserved the full atomic four-module updater for normal 3.4.1 and later
  updates. The panel detects modules omitted by a legacy update and offers a
  signed same-version repair, installing optional semantic and MCP components
  before the launcher is activated.

## 3.4.0

- Replaced lexical “related match” with optional, strictly offline sentence
  embeddings loaded only from a user-selected local model directory.
- Added OCR diagnostics and selective reindexing for one encrypted Recall
  moment without weakening exclusions or creating a persistent plaintext index.
- Added atomic, owner-private restore journals with per-application outcomes,
  failure details and safe retry when the source session still exists.
- Added scrubber timelines, near-duplicate scene grouping, bookmarks,
  collections and private notes to the GTK and Qt Recall workflows.
- Added resumable targets for LibreOffice, JetBrains IDEs and observable browser
  URLs alongside the existing VS Code, Obsidian and generic file adapters.
- Added schema-4 monitor topology capture and bounded cross-topology geometry
  reconciliation on Windows, macOS, KDE/general Linux and GNOME.
- Added extractive local Ask with explicit snapshot citations and an opt-in,
  read-only MCP stdio adapter with no write-capable tools or network listener.
- Added password-encrypted, authenticated, size-bounded session/Recall transfer
  archives; imported Recall content is re-encrypted with the destination vault.
- Corrected the Windows release signing step's stale archive version and added
  regressions for journals, semantic ranking, encrypted transfer, MCP and
  monitor fallback.

## 3.3.0

- Added accessibility-first Recall indexing: supported applications can expose
  visible text directly, with per-window OCR retained as the fallback. Search
  identifies these results as application content.
- Added bounded deep-return targets for validated files, observable URLs, VS
  Code and Obsidian moments.
- Added explicit capture-health metadata for expected, eligible, captured,
  missing, excluded and protected windows, surfaced in the Recall detail view.
- Added automatic private/protected-context redaction. Individual protected
  window images are omitted and the shared display overview is withheld while
  safe independent window images continue to be stored.
- Added restore previews on GNOME, Windows, macOS, KDE and generic Linux. Users
  can uncheck applications before any process is launched.
- Added a read-only local JSON API over inherited stdin/stdout pipes for Recall
  search, status and restore planning. It exposes no socket and accepts no
  launch, delete or update method.
- Added schema-3 portable session fields for accessibility text, deep targets,
  protection reasons and capture diagnostics, while retaining older-session
  loading.
- Added regressions for accessibility search, capture completeness, protected
  pixels, selective restore, the local API and GNOME/portable parity.

## 3.2.3

- Added reproducible Ubuntu/Launchpad source packaging for Ubuntu 26.04 and a
  classic-confinement Snap definition for the portable KDE/general GNOME
  edition.
- Added release-derived WinGet, Chocolatey, AUR and Homebrew submission
  metadata with locally calculated SHA-256 hashes.
- Extended tagged releases with a downloadable package-manager metadata bundle
  and documented channel status, maintainer safeguards and promotion policy.

- Fixed GNOME Privacy Recall so one visible user-excluded application no longer
  cancels screenshots for every other open application.
- Kept capturing and OCR-indexing the independently rendered windows of allowed
  applications while suppressing the shared display overview that could expose
  pixels from an excluded application.
- Added a compositor-independent regression for the all-images versus
  privacy-safe windows-only capture policy.

## 3.2.2

- Fixed GNOME window-OCR results so the large right-hand Recall screenshot
  receives the same highlight boxes already visible in the small result card.
- Made the matched screenshot identity explicit in GNOME and portable search
  results instead of assuming that OCR coordinates always belong to image zero.
- Fixed display-level OCR results on Windows, macOS, KDE Plasma and generic
  Linux so the detail viewer selects and highlights the display overview rather
  than an unrelated first window.
- Added regressions for matched-window and display-preview highlight routing.

## 3.2.1

- Added native touchpad control to the large Privacy Recall preview on GNOME,
  Windows, macOS, KDE Plasma and generic Linux: two-finger scrolling pans an
  enlarged screenshot and pinch gestures zoom it.
- Added Ctrl+touchpad/mouse-wheel zoom as a dependable cross-platform fallback
  while leaving unmodified scrolling available to the preview viewport.
- Kept the same point in view while changing zoom, including during continuous
  pinch gestures, and added an in-context gesture hint beside the preview.
- Added source-level and package regressions for both GTK and Qt gesture paths.

## 3.2.0

- Rebuilt Recall search as an adaptive master-detail browser. Results remain
  visible beside a substantially larger screenshot, and every captured window
  is directly selectable from a horizontal filmstrip.
- Added remembered Visual and Compact result modes, single-click selection,
  double-click/full-screen viewing and keyboard navigation for images and zoom.
- Added Fit, 100% and Zoom-to-match controls plus OCR occurrence counters,
  previous/next match navigation, automatic centering and a pulsing highlight.
- Added explicit exact-window, display-overview, metadata-only, privacy-excluded
  and unavailable-capture states instead of one ambiguous missing-image card.
- Added Storage saver (960 px), Readable text (1440 px) and High detail (1920 px)
  preview profiles to GNOME, Windows, macOS, KDE and generic Linux editions.
  The bounded 960-pixel profile remains the default.
- Updated the Recall guide, roadmap and synthetic demo for the new workflow.

- Reorganized the complete documentation set around a new index and dedicated
  Privacy Recall workflow guide. Corrected stale project names, updater/OCR
  behavior and shipped per-window capture claims.
- Modernized the roadmap into a shipped 3.1.9 foundation, two next priorities,
  eight planned/research tracks, continuous engineering gates and explicit
  privacy non-goals.
- Added a reproducible synthetic Recall walkthrough as an animated WebP,
  downloadable H.264 MP4 and static poster, plus documentation/media link
  regression checks.

## 3.1.9

- Bundled pinned Czech and English fast Tesseract models so Recall recognizes
  mixed Czech/English application text without a separate language-pack
  installation. Recognition remains fully local and opt-in.
- Included the models, TSV configuration, license and provenance in Debian,
  signed user-local update and PyInstaller portable layouts. The in-app updater
  now validates and atomically installs the OCR directory before activating the
  new application launcher.
- Added immutable SHA-256 checks for every vendored OCR resource plus regression
  coverage for system/source discovery and real package extraction into a
  user-local install.

## 3.1.8

- Improved screenshot OCR before recognition without enlarging the encrypted
  preview library. SessionSifu now creates a short-lived owner-only grayscale
  working image, applies contrast correction, upscales small interface text up
  to 3× within a 2400-pixel bound and sharpens it before Tesseract processing.
- Added an explicit OCR DPI hint and made Pillow a runtime dependency for the
  GNOME and portable editions. The original compact JPEG remains the only
  image persisted in the encrypted vault; the OCR working copy is always
  deleted after recognition. When an installed Tesseract language model matches
  the desktop locale, SessionSifu selects it automatically alongside English.
- Simplified Recall browsing into one clear result per row with one matched
  screenshot, human-readable match explanations, live search debounced by 250
  ms and primary **Open**/**View screenshots** actions. Copy and deletion
  commands now live in a compact **More** menu.
- Removed the ambiguous timeline slider. Date/application filters and the
  chronological result list now provide the timeline navigation directly.
- A window-level search result now keeps the complete captured window set, so
  **View screenshots** can browse the entire saved moment while still opening
  and highlighting the exact matching window first.
- Added regression coverage for private OCR preprocessing, bounded upscaling,
  cleanup, the single-column browser, debouncing and the compact action menu.

## 3.1.7

- Replaced flat OCR output with confidence-filtered Tesseract TSV word data.
  Low-confidence recognition noise is no longer added to the encrypted search
  index, while accepted words retain normalized image coordinates.
- Search results now return the exact matching OCR word boxes and draw a
  high-contrast translucent highlight over the corresponding window or display
  screenshot. The highlight is also retained while browsing the GNOME window
  gallery.
- Added the same encrypted OCR-coordinate model and highlighted result
  thumbnails to the portable Windows, macOS, KDE and general Linux editions.
- Kept OCR word coordinates inside the existing AES-GCM record envelope; no
  persistent plaintext OCR or spatial index is created.
- Added regressions for TSV confidence filtering, coordinate normalization,
  search-to-box matching and the highlighting surfaces.

## 3.1.6

- Added a dedicated encrypted window gallery to the GNOME Recall browser.
  **Browse N windows** opens every linked window image separately with
  Previous/Next navigation and window-title context instead of always opening
  image zero (the display overview).
- Changed screenshot OCR to Tesseract sparse-text mode, which better fits
  application interfaces containing scattered controls, labels and document
  fragments.
- Added bounded prefix and typo-tolerant OCR fallback matching for recent
  encrypted history when an exact FTS5 token is unavailable. The fallback is
  performed only in memory and does not create a plaintext index.
- Added regressions for gallery ordering, window-first image selection, OCR
  prefixes and common one/two-character recognition errors.

## 3.1.5

- Fixed the user-local updater so its matching `recall_engine.py` takes
  precedence over an older distro-owned module in `/usr/lib/sessionsifu`.
  This restores encryption and indexing of every captured window image; the
  stale system engine had finalized only the single display screenshot.
- Added an installation regression that replaces the user-local Recall engine
  with a sentinel and verifies the installed launcher imports it.
- Added conservative cleanup for stale plaintext Recall staging images left
  by an interrupted or legacy finalizer, while preserving fresh captures and
  unrelated files.

## 3.1.4

- Fixed GNOME 50 all-window Recall capture by resolving every
  `Meta.WindowActor` through `get_meta_window()` before matching it to the
  saved session. The legacy actor property had left the per-window capture
  queue empty while the single display screenshot still succeeded.
- Added always-visible warning diagnostics when saved windows cannot be
  matched or rendered, including expected, matched and captured counts.
- Applied the corrected actor lookup to screenshot privacy exclusions so an
  excluded application visible in any open window still blocks display capture.
- Added regression coverage for the GNOME 50 actor accessor and capture-count
  diagnostics.

## 3.1.3

- Fixed GNOME/Wayland per-window Recall capture by normalizing numeric live
  Mutter window IDs and JSON window IDs before matching compositor actors.
- Added duplicate scheduling protection and capture-count diagnostics for the
  bounded per-window screenshot batch.
- Stopped substituting an unrelated full-display crop when an inactive
  window's exact compositor image is unavailable; such results now show the
  privacy-safe unavailable-preview state.
- Added regression checks for Wayland ID normalization and exact-window
  preview fallback behavior.

## 3.1.2

- Added bounded, compressed and encrypted screenshots for up to 64 eligible
  open windows in each opt-in Privacy Recall capture on GNOME, Windows, macOS,
  KDE and portable Linux, with display-crop fallback where a native window
  surface is unavailable.
- Linked each window image and its optional local OCR directly to the matching
  searchable window record, so visual-text queries and result thumbnails no
  longer depend on an approximate full-display crop.
- Prevented portable shared-display pixels from being stored when an excluded
  application is visible, while preserving independently mapped previews for
  eligible windows.

## 3.1.1

- Fixed the GNOME Recall search window crashing at startup by using the GTK
  tree-model row API instead of a Gio list-model method.
- Fixed application filtering on GNOME, Windows, macOS, KDE and portable Linux
  so selecting an app matches its full name or identifier exactly and cannot
  leak similarly named application windows into the result list.
- Hardened GNOME Shell extension teardown so late window events cannot access a
  released settle-wait map during extension reload, logout or Shell shutdown.
- Added regressions for GTK model population, colliding app names and teardown
  guards.

## 3.1.0

- Changed Recall search from one result per desktop snapshot to one result per
  individual application window, with separate application, title and opted-in
  file indexing and optional related-window ranking.
- Added focused-window ranking on GNOME, plus application filters and
  window-specific reopen targets to the GNOME and portable Windows, macOS, KDE
  and Linux search paths.
- Added encrypted display geometry metadata so GNOME can crop the matching
  window from its display preview in memory without storing duplicate images.
- Added window-cropped preview, view and copy-image actions to the GTK browser,
  plus matching thumbnails, filtering and reopen actions in the portable Qt
  popup.
- Kept unfiltered browsing as a chronological desktop timeline and fixed its
  Earlier-to-Now slider direction and Show All reset action.
- Hardened query-time exclusions: if an old capture contains an excluded
  application, non-excluded window metadata remains searchable but the shared
  screenshot and OCR are withheld to prevent pixel leakage.
- Added per-window search, app-filter, focus ranking, display mapping and
  exclusion-preview regression coverage.

## 3.0.2

- Fixed user-local updates failing to restart with `ModuleNotFoundError:
  recall_engine` by installing the Recall engine into SessionSifu's private
  user-data library before atomically activating the new launcher.
- Added an executable regression test that launches a user-local installation
  and proves its companion Python module can be imported.

## 3.0.1

- Fixed the tag-only publisher by checking out the tagged repository before
  `gh release --verify-tag`; every platform artifact already built successfully.

## 3.0.0

- Rebuilt Privacy Recall as an AES-256-GCM encrypted vault. GNOME prefers the
  operating-system credential store and reports when it must use the private
  fallback key. Portable builds use the Windows Credential Locker, macOS
  Keychain, Secret Service/KWallet where available, then the same private-key
  fallback without abandoning an existing vault.
- Added an ephemeral SQLite FTS5 search index, optional on-device Tesseract OCR,
  ranked Text/OCR/File/Application/Related matches and encrypted previews.
- Added a scrub-able visual timeline, application/date filters, full snapshot
  viewing, copy-text/copy-image actions and exact file/observable-URL reopening.
- Added deletion by snapshot, application, website, time boundary or complete
  history, plus encrypted storage quotas and unchanged-frame deduplication.
- Added timed pauses for 15 minutes, one hour, until tomorrow or indefinitely
  in the GNOME top-bar and portable tray paths.
- Added application and observable-domain exclusions, default-on sensitive-text
  filtering and capture diagnostics with duration, preview count, OCR size,
  vault size, encryption backend and skip reason.
- Moved finalization, OCR, encryption, FTS and preview decoding outside GNOME
  Shell so capture failures cannot destabilize the compositor.
- Added Qt display preview capture for Windows, macOS, KDE and portable GNOME,
  subject to each operating system's screen-recording permission.
- Added encrypted-vault, preview, exclusion, deletion, quota and migration
  regression tests and updated release dependencies and documentation.

## 2.5.2

- Fixed Recall previews being discarded whenever SessionSifu's manager or
  search window was visible. The built-in self-exclusion now suppresses only
  SessionSifu metadata, rather than the complete screenshot capture.
- Preserved fail-closed screenshot blocking for user-configured privacy
  exclusions such as messaging or password-manager applications.
- Reworded empty preview cards and screenshot settings to distinguish skipped
  or unavailable previews from intentional metadata-only capture.
- Added a standalone exclusion-policy regression test and updated privacy
  documentation.

## 2.5.1

- Added a live recording badge to the GNOME top-bar icon while Privacy Recall
  metadata or screenshot previews are being saved.
- Added matching saving feedback to the portable Windows, macOS, KDE and Linux
  tray icon, tooltip and Recall menu action.
- Made capture activity reference-counted and failure-safe so overlapping
  metadata/preview work cannot flicker or leave the indicator stuck on.
- Added GNOME activity-state and cross-platform tray integration regression
  checks to the release build.

## 2.5.0

- Removed shell interpretation from GNOME fallback restore. Saved applications
  now launch only through a bounded, validated argument array.
- Added Ed25519-signed, expiring stable update manifests with an embedded public
  key, rollback protection, repository confinement and size/SHA-256 checks.
- Migrated SessionSifu configuration directories to `0700` and files to `0600`.
- Closed Recall screenshot exclusion/lock timing gaps and purge previews when
  screenshot capture is disabled.
- Removed unbounded regular expressions and dynamic matching calls from GNOME
  Shell, and rate-limited state-changing D-Bus operations.
- Pinned GitHub Actions to immutable commits and portable build inputs to exact
  versions; expanded security and permission regression checks.
- Reduced sensitive restore/save logging and updated all security documentation.

## 2.4.0

- Replaced the single full-size Recall PNG with one bounded JPEG preview per
  connected display. A separate helper crops, downsizes and compresses the
  images after GNOME Shell completes its asynchronous desktop grab.
- Added application-window crops to metadata search results: matching app,
  window-title and opted-in file keywords now show the relevant window area
  from its display preview, without storing duplicate per-app images or using
  OCR.
- Added schema-1 Recall compatibility while emitting schema 2 with a bounded
  display manifest, private atomic preview replacement and complete cleanup of
  legacy, raw and per-display image files.
- Reduced Shell-side image work to one non-overlapping capture and moved image
  decoding/compression out of GNOME Shell's process.

## 2.3.3

- Fixed Recall **Capture Now** after an in-app or package upgrade by detecting
  the stale live D-Bus API, safely cycling only the SessionSifu extension and
  retrying capture after the current integration reconnects.
- Added a clear **Reload Integration** state instead of exposing the raw D-Bus
  `UnknownMethod` error when GNOME Shell still has older extension code loaded.
- Kept logout/login as a fallback only when GNOME rejects or cannot complete the
  live extension reload.

## 2.3.2

- Kept logging safe before GNOME preferences are initialized, so the real
  open-file performance smoke test behaves identically on clean Ubuntu 26.04
  release runners and installed desktops.
- Restored the Debian release path after the new Recall latency test exposed
  that pre-initialization edge case in CI.

## 2.3.1

- Made Recall metadata writes start immediately through GIO's asynchronous
  atomic-replacement API instead of waiting for a low-priority Shell idle slot.
- Reduced open-file discovery to bounded scans and removed redundant synchronous
  filesystem probes across hundreds of descriptors and recent-document entries.
- Made screenshot preview encoding independent from metadata completion, with
  overlap protection that drops a preview rather than delaying later snapshots.
- Cached sanitized Recall summaries and throttled retention pruning to avoid
  repeatedly reading and scanning the complete history during normal capture.
- Kept restore-time file validation, exclusion enforcement, private permissions
  and local-only screenshot handling unchanged.

## 2.3.0

- Replaced the unreliable Ubuntu extension-only Recall accelerator with a
  GNOME Custom Shortcut entry managed by both the app and the extension. The
  configured accelerator now launches the search surface through GNOME's
  standard media-keys service and remains customizable in SessionSifu.
- Added an explicit **Browse Recall Snapshots…** action to the GNOME top-bar
  and portable tray menus.
- Added an optional, separately gated full-desktop PNG preview for GNOME Recall
  entries. Screenshots remain off by default, use private file permissions and
  are skipped while the session is locked or an excluded application is visible.
- Rebuilt the GTK Recall popup as a searchable screenshot-card browser. Search
  matches application names, window titles and separately opted-in file paths;
  it does not perform OCR.
- Added screenshot thumbnails to Recall results in the main manager and ensured
  screenshot assets are pruned and deleted with their metadata entries.
- Changing the excluded-app list now removes existing screenshot previews because
  pixels captured before a new exclusion cannot be safely redacted afterward.

## 2.2.1

- Fixed the GNOME/Ubuntu Recall search shortcut being silently unregistered
  whenever Recall capture was paused. Existing Recall history can now be
  opened from the shortcut independently of new capture.
- Added an in-app keyboard-capture editor for the GNOME shortcut and a direct
  **Open Search** test action. Changes are applied immediately by GNOME Shell.
- Re-register the GNOME keybinding when its accelerator changes and accept it
  while the overview or a Shell popup is open.
- Added a validated, editable cross-platform shortcut for Windows, macOS, KDE
  and portable Linux. Native registration and tray/local labels update without
  restarting SessionSifu.
- Added shortcut normalization and GSettings mutation regression tests.

## 2.2.0

- Applied application exclusions during every Recall query as well as capture,
  so newly excluded applications, their window titles and opted-in file paths
  are immediately redacted from existing history search results.
- Added a dedicated, keyboard-oriented Privacy Recall search popup to GNOME,
  KDE, Windows, macOS and portable Linux editions.
- Added the opt-in `Ctrl+Alt+Space` global Recall search shortcut while Recall
  is active: GNOME uses a Shell keybinding, Windows uses `RegisterHotKey`, macOS
  uses an exact modifier/key event monitor and Linux requests compositor access
  through the XDG GlobalShortcuts portal.
- Added tray/top-bar search actions and an application-local shortcut fallback.
- Kept stored Recall history searchable while new capture is paused.

## 2.1.0

- Added experimental Privacy Recall as a pure feature flag that is disabled by
  default on GNOME, KDE, Windows, macOS and portable Linux editions.
- Added bounded local activity timelines containing sanitized application,
  window, workspace, monitor and geometry metadata without screenshots,
  clipboard data, keystrokes or network upload.
- Added application exclusions, configurable one-hour through seven-day
  retention, searchable history, permanent deletion and a separate opt-in for
  full open-file paths.
- Added user-only Recall directories/files on POSIX platforms and atomic writes
  in the portable engine.
- Added persistent GNOME top-bar and portable tray status/pause controls while
  Recall capture is active.
- Kept screenshot capture, OCR and semantic indexing unavailable until
  OS-backed encryption and sensitive-content exclusion receive security review.

## 2.0.0

- Added a shared, validated session model and atomic five-snapshot storage for
  Windows, macOS, KDE Plasma and portable GNOME builds.
- Added a Win32 backend for application, document and window-geometry capture
  and restoration.
- Added a macOS backend using System Events and the public `open` command, with
  explicit Accessibility-permission diagnostics.
- Added a KDE Plasma 6 backend using `kdotool` for native Wayland window and
  virtual-desktop handling, with `wmctrl` fallback on X11.
- Added a generic Linux/GNOME portable fallback, while retaining the existing
  GNOME Shell 50 extension as the full-fidelity Wayland backend.
- Added a shared Qt manager and system-tray menu, portable command line, named
  sessions and configurable automatic snapshots.
- Added PyInstaller packaging for Windows x64, macOS arm64/x64 and Linux
  x64 alongside the existing GNOME Debian package.
- Added a GitHub Actions pipeline that tests all target operating systems,
  builds release artifacts and publishes tagged releases with SHA-256 sums.
- Added a public ten-item roadmap and expanded architecture, installation,
  privacy and contribution documentation for the new platform family.

## 1.3.1

- Fixed the GNOME top-bar icon appearing as a plain white circle.
- Rebuilt the symbolic yin-yang mark from Shell-safe filled paths without SVG
  masks or a closed outer ring, preserving the transparent half at 16 pixels.

## 1.3.0

- Introduced a dedicated SessionSifu identity based on interlocking yin-yang
  session and restoration shapes.
- Replaced the generic application and top-bar restore icons with matching
  SessionSifu artwork and added a reusable horizontal project logo.
- Added the generated visual concept to the branding sources for future design
  work.
- Prevented rapid automatic or manual snapshots created within the same second
  from overwriting each other by adding millisecond precision while retaining
  compatibility with existing history filenames.

## 1.2.3

- Paces previous-session launches instead of starting every saved application
  concurrently, reducing startup pressure on Wayland, portals and Electron's
  shared GPU process.
- Waits 750 milliseconds after a new window appears before restoring its
  monitor, workspace and geometry.
- Stops all pending application and window restoration after logout, reboot or
  shutdown is confirmed.
- Sends saved file paths only to desktop launchers that declare at least one
  real document MIME type; protocol-only launchers such as Signal are excluded.
- Corrects the previous-session startup delay to use seconds as shown in the
  preferences instead of interpreting the value as milliseconds.

## 1.2.2

- Fixed a GNOME Shell crash when a window closed while its saved maximization
  and geometry were being restored on Wayland.
- Rejects unmanaged windows, removed monitors, invalid geometry and excessive
  workspace indices before calling Mutter window operations.
- Serializes per-window restore callbacks and cancels monitor waits and delayed
  geometry work when a window closes or the extension is disabled.
- Stops recording incomplete windows without a WM class into a `null` session
  folder.

## 1.2.1

- Added document discovery from process arguments and GNOME's recent-file
  database, including explicit documents stored below hidden project folders.
- Added exact window-title matching and most-recent selection for duplicate
  filenames.
- Restores every unique document belonging to an application, including when
  the application is already running.
- Replaced the system-installer update handoff with verified, atomic user-local
  installation of the manager and GNOME integration.

## 1.2.0

- Added best-effort capture of readable regular files exposed by each window
  process and restoration through the application's desktop launcher.
- Added safety filtering for hidden state, system resources, deleted files and
  special descriptors, with a limit of 32 paths per process.
- Added **Turn Off SessionSifu** to the GNOME top-bar menu.
- Updated privacy, architecture and troubleshooting documentation.

## 1.1.1

- Added 30-second and 1-minute automatic snapshot intervals.
- Retained five minutes as the default interval.
- Expanded installation, upgrade, privacy, updater, troubleshooting,
  architecture and development documentation.

## 1.1.0

- Added continuous full-session snapshots with five-file rolling history.
- Added snapshot creation and history restoration to the GTK manager.
- Added a GitHub-backed update manifest and verified Debian package downloads.
- Added detection and replacement of older per-user GNOME integrations.

## 1.0.2

- Improved GNOME extension discovery on first installation.
- Queued extension enablement when GNOME Shell required a new login session.

## 1.0.0

- Initial SessionSifu release for Ubuntu 26.04 and GNOME Shell 50.
- Added the GTK manager, GNOME top-bar integration, session D-Bus API and Debian
  packaging around the inherited session engine.
