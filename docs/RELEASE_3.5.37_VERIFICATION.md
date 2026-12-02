# SessionSifu 3.5.37 verification

Scope: GNOME main-loop responsiveness risks in background window tracking and
saving. No recovery-data migration, restore pacing change, crash-checkpoint
removal, extension auto-enable, forced logout or live restore is included.

## Changes and evidence boundary

- Window-created mapping no longer forces a synchronous global settings flush.
- Existing infrastructure-window policy is applied before tracking and queueing.
- Window-save batches serialize, own stable cancellation tokens, coalesce later
  changes and release completed references. Disabled trackers ignore late work.
- Background argv document discovery retains candidates without filesystem
  probes; restore-time file validation and durable retry checkpoints remain.

The December 2 journal confirms an unresponsive GNOME Shell but contains no
captured live stack proving the responsible callback or a JavaScript spin loop.
These are confirmed code-risk corrections, not proof that all reported freezes
have been eliminated. Optional provider isolation on the investigating host is
not applied by this release or imposed on other installations.

## Validation gates

`tests/shell-responsiveness-smoke.mjs` exercises 10,000 synthetic change events,
single-batch ownership, queued follow-up changes, completed-token cleanup,
late teardown, infrastructure filtering, no global settings flush on window
creation and no document-path probes during capture. Restore validation remains
enforced. The regression is part of `packaging/build-deb.sh`.

Existing LibreOffice ownership, manual-recovery byte preservation, restore
queue, compositor serialization, tiling/layout, shutdown, Recall, signatures,
settings, package and documentation tests must also pass. All tests use fake
desktops, temporary storage, in-memory settings or a private test-only D-Bus.

## Publication status

Release-candidate source. Hosted CI, immutable artifact verification and signed
feed publication are pending; this file will record verified outcomes rather
than infer success from a local build. macOS notarization, Windows signing and
Snap Store credentials retain their existing external prerequisites.
