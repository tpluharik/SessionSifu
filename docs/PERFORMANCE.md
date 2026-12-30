# Recall search performance

## 3.5.38: launch-first GNOME restoration

The paced launch phase no longer awaits each application's windows or layout.
After launching, a readiness-driven reconciliation pass arranges windows through
the existing serialized native queue. Slow/unavailable apps have independent
deadlines and cannot block a ready app's placement. First-frame/shown/title
callbacks and already-running app reuse obey the launch-phase gate.

The eight-second launch floor, configured larger intervals, window settling and
native-operation guards remain. No unbounded startup workers or parallel native
layout operations are introduced. Each ready entry gets its first placement turn
before its ten-second retry budget starts; a large ready backlog cannot expire
without an initial attempt. Recovery data is retired only after placement and
unchanged-byte validation, including command-launch records.

In virtual time, a permanently STARTING first app launches at 0 seconds, the
second app at 8 seconds, and the second app is arranged at 9 seconds. The first
entry expires at 30 seconds with its record retained. This demonstrates removal
of head-of-line readiness blocking, not a measured native startup speedup.
Six reused windows take five seconds of entry spacing plus one shared settle
second in the fixture. The historical 3.5.31 timings below describe that release.
Native timing, multi-monitor startup load and long-term stability still require
operator-controlled desktop validation. Portable restoration is unchanged.

## 3.5.33: avoid LibreOffice document replay

GNOME restoration captures per-window document candidates and shares pending
document identities across suite launchers and restore queues. Superseded records
are archived once by content hash and excluded from automatic replay; an accepted
document request is distinct from unfinished layout work. Deferred close cleanup
uses byte comparisons rather than directory sweeps. Archives are deliberately
not purged automatically. All launch/settle/native pacing remains unchanged.
Regression fixtures cover these state transitions, not live desktop timing.

## 3.5.32: layout safety hardening

Layout guards remain valid across every asynchronous monitor/geometry wait.
Monitor changes invalidate old work, including requests still in the shared
compositor queue, and pause fresh layout and paired tiling/raising until one
second after the last change. Launching applications remains permitted. The
quiet period uses a monotonic clock and no recurring idle timer.

Unmaximizing still has a minimum 500 ms settle delay. Geometry is applied only
after the window reports that it is no longer maximized; a two-second deadline,
cancellation, fullscreen transition, disappearance or monitor-generation change
aborts that attempt. An unresolved restore record remains available for retry.
This checks reported state, not a guarantee that all compositor animations have
finished. Validation is isolated fault injection with fake windows, not live
Wayland crash reproduction or a claim about the cause of the 8 October logouts.

## 3.5.31: conservative restore scheduling

GNOME named restores group records by application and register the complete
expected-window group before launch. Reused apps/windows use the existing
one-second minimum entry interval rather than an eight-second per-record gap.
Actual application launches and additional document launch requests retain at
least eight seconds of spacing, measured from the actual native request; larger
user-configured intervals are respected. The first launch has no extra wait.

Readiness waits wake on `notify::state`, `windows-changed` and window-title
changes, retaining the one-second timer fallback and 30-second startup deadline.
The one-second window settle, 750 ms native pacing, monitor-change confirmation,
500 ms unmaximize delay and single compositor-operation queue are unchanged.
Native operations never run concurrently or release ownership on a timeout.

Unmatched layouts receive an initial attempt and share one final ten-second
retry budget. The expected-window map remains valid during the entire restore,
so existing shown/title callbacks can complete late layouts. Records are
retired only after layout success and only if their saved bytes have not changed.
Cancellation disconnects temporary readiness handlers and cancels their timers.
Every later native reconciliation attempt has a durable application checkpoint.
The retry budget cannot preempt native operations or bound a compositor hang.

Previous-session preparation uses at most four asynchronous file reads; results
retain their original order, and cancellation stops new reads. Matching uses a
per-call exact-title/class index, preserving the existing one-to-one assignment,
first-match ordering and LibreOffice class-transition rules. No fuzzy document
matching or persistent cache of native window objects was added.

Isolated regressions use virtual time and fake applications/windows. Six already-
running windows use five seconds of entry spacing instead of forty, and five
unmatched layouts share ten seconds of retry waiting instead of fifty. An
80-document exact-title fixture needs 80 authoritative candidate checks rather
than scanning 6,400 window/record pairs. These are scheduling/algorithm fixtures,
not native-desktop latency benchmarks or a stability guarantee.

Portable backend concurrency, reduced settle/native pacing and parallel startup
remain unchanged pending platform-specific validation. Earlier published assets
remain historical releases; the 3.5.31 package carries these source changes.

## 3.5.24 audit follow-up

The earlier full-record LRU could thrash above capacity. Search now maintains a
separate 32 MiB compressed memory-only metadata cache, updates only changed/
deleted FTS rows, and loads full OCR-box manifests for candidate results.
Coordinate data and image quality are unchanged. See [audit notes](STABILITY_AUDIT.md).

Portable capture applies backpressure between GUI pixel grabs and worker
compression instead of collecting 64 raw windows. Full images and filmstrip
thumbnails load asynchronously with stale-selection checks. Restore, selected
OCR reindex and local answers use bounded workers. GNOME staging uses async I/O.

Historical timings below are not new release benchmarks. Synthetic regressions
verify that a warm query decrypts at most its selected full manifest and adding
one record indexes that record only, even with a small test-only detail LRU.
Native multi-monitor peak RSS and latency remain hardware-validation work.

## Adaptive energy policy

Automatic desktop snapshots now skip unchanged state and recurring capture runs
no more often than every 15 minutes on battery. Privacy Recall keeps the configured five-minute
cadence on AC power, but uses at least 15 minutes on battery and 30 minutes below
20 percent. Below 10 percent it pauses new Recall moments. OCR is deferred while
on battery; screenshot previews are withheld below 20 percent or while GNOME's
power-saver profile is active. Battery previews use the bounded storage profile.
After AC power returns, one newest power-deferred OCR moment resumes in a bounded
background job; a return to battery cancels the remaining images safely.

GNOME focus changes now queue only the previous/current window rather than a
whole-workspace capture. Cache passes are globally limited to 30 seconds on AC
and two minutes in an energy-saving state, with per-window freshness limits of
60 seconds and five minutes respectively. Periodic captures reuse a fresh cache
image before requesting another compositor render. Portable timers are coarse,
and capsule status polling runs only while its page is visible.

SessionSifu 3.5.4 removes repeated vault-wide work from both Recall capture and
interactive search. The optimization does not create a persistent plaintext
database and does not move compositor APIs onto worker threads.

## Bottlenecks addressed

Before 3.5.0, each debounced query decrypted every metadata record, parsed its
JSON and rebuilt two SQLite FTS5 tables. A missing or misspelled term could then
scan up to 2 MiB of raw OCR and repeat edit-distance comparisons for the same
words. Optional semantic search encoded every document again. The viewers also
decoded several full screenshots for every result before those cards were
visible.

The current design:

- rejects unchanged GNOME captures before OCR and reuses encrypted OCR for
  byte-identical portable images;
- caps CPU-heavy OCR and thumbnail decoding at two workers;
- keeps only the short native pixel grab on the GUI/compositor thread, then
  compresses, recognizes, encrypts and prunes in background work;
- snapshots process metadata once per PID and Linux accessibility applications
  once per capture;
- batches KDE KWin discovery and restore, with the previous compatible tools as
  a fallback;
- makes GNOME window tracking event-driven instead of waking every 500 ms;
- caches at most 128 MiB of decrypted record JSON in an in-process LRU;
- reuses one memory-only FTS5 index until a record name, size or modification
  time changes;
- bounds database candidates and selects the top result set before validating
  file targets or computing highlights;
- caches immutable record inventories and prunes the encrypted vault in one
  storage pass;
- compares typo queries with a dictionary bounded to 100,000 unique OCR terms
  and 500,000 window references;
- caches up to 4,096 offline semantic document vectors by key and content
  digest;
- runs GTK and Qt retrieval on a worker and ignores stale query generations;
- renders 24 results at a time; and
- decrypts one downscaled thumbnail per visible Visual result, none in Compact
  mode, and a full image only when selected.

`clear_search_cache()` closes the FTS connection and drops decrypted records on
security-sensitive lifecycle paths. Process exit always releases the same
memory. Exclusions are still applied to every result: an index hit never makes
an excluded window or shared preview visible.

## Reproducible synthetic check

For the session-continuity hot path, run:

```bash
python3 tools/benchmark-work-continuity.py --windows 30 --iterations 100
```

Add `--json` for machine-readable results. The fixture contains only generated
application identities, titles, geometry and file names. It measures validated
session loading, serialization and application of persistent window rules; it
does not launch applications, manipulate the desktop or include user data.
Publish the operating system, Python version, CPU, run parameters and complete
JSON output with any claimed result. CI runs a smaller smoke sample to prevent
the benchmark itself from silently breaking, but intentionally avoids fragile
wall-clock pass/fail thresholds.

The development benchmark uses 500 encrypted metadata records containing 4,000
synthetic windows. After the 3.5.4 changes, repeated exact search measured about
9.7 ms mean (9.4 ms median, 11.9 ms p95) in the portable store and about 7.9 ms
mean (7.4 ms median, 9.2 ms p95) in the GNOME store. Earlier 3.5.0 engineering
checks on the same corpus class measured about 19 ms for portable warm exact
search, while the pre-index design repeatedly took 78–411 ms depending on the
query. Fixture generation and hardware vary, so only orders of magnitude are
meaningful across runs.

These figures are engineering measurements, not hardware guarantees. OCR model
execution, screenshot capture and first-vault indexing remain proportional to
the selected quality, image count and device. Automated regressions verify
cross-worker index reuse, cache clearing, semantic vector reuse, exclusion
redaction and current search behavior rather than enforcing fragile wall-clock
thresholds in CI.
