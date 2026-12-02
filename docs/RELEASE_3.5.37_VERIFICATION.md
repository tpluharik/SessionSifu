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

Published as [v3.5.37](https://github.com/tpluharik/SessionSifu/releases/tag/v3.5.37),
public, immutable and not a prerelease. Extension revision: 71.

- Reviewed source: `30464c14fa470f4f0c31598cb382a458c8b8f61f`.
- [Main preflight](https://github.com/tpluharik/SessionSifu/actions/runs/46984186525):
  all platform tests, audits, Debian compatibility and frozen bundle checks passed.
- [Tag workflow](https://github.com/tpluharik/SessionSifu/actions/runs/46986253163):
  passed. Its initial Apple Silicon jobs were cancelled because GitHub could not
  acquire hosted ARM runners; annotations explicitly cited capacity constraints.
  The retry passed with no source changes or waived gates.
- All 13 main-preflight and 13 tag-workflow audit JSON reports were downloaded
  and checked: zero known advisory findings in their resolved dependencies.
- All 13 release assets were downloaded. All 12 checksum entries and 10
  provenance entries matched; extracted GNOME code and launcher matched the
  reviewed source, and package/extension versions matched 3.5.37/revision 71.
- GitHub attestation verification passed for the Debian package and checksum
  inventory, enforcing the exact repository/workflow, source digest, tag ref and
  hosted-runner policy. The attestation subjects bind all 13 release assets.

## Signed update publication

- Debian size: 3,843,916 bytes.
- SHA-256: `38544932faa809e572e54837ff60988f1af02e6d9ca7143ca3e223aa3dd187be`.
- Exact attested native mirror: commit
  `9cef5bf887f8d1e28e821d8a545da656f5761e2a`.
- Signed indexes/signatures published together in commit
  `2dcab99e83aabe28dfbac9ba430fe52555cc365d`.
- All three indexes use the unchanged embedded Ed25519 key. Public downloads
  matched the reviewed signed bytes and signatures exactly.
- Issued: 2 December 2026 at 23:14:04 UTC (3 December locally in Prague).
  Expires: 16 January 2027 at 23:14:04 UTC, the normal 45-day lifetime.
- Both native feeds retain the existing commit-pinned raw-mirror delivery route
  and bind the same byte-identical CI package. Minimum client versions remain
  2.5.0 for legacy and 3.5.35 for v2. The public mirror was downloaded and hashed.
- Actual 3.5.34, 3.5.35 and 3.5.36 native updater code passed public metadata
  authentication and package download/size/SHA-256/version checks with unchanged
  production URLs, trust rules and timeouts. Only temporary caches were used.
- The portable production updater, using a prior-version installation identity,
  passed public discovery, signed-index verification, checksum agreement and
  actual Linux bundle download with unchanged transport/trust/timeouts. The
  105,343,952-byte bundle matched SHA-256
  `2a39e25ec0ef18133e5c35ff80a43ac5bfeeb8389551e5b90dc69929fa00735c`.

Post-tag commits contain verified delivery bytes, signed metadata and docs, not
rebuilt or replaced release artifacts. Redundant application CI is skipped for
those data/documentation-only commits; the tagged source passed all gates.

## Runtime and external channel limits

No live desktop restore, Shell restart, forced logout, local release installation,
key rotation or user recovery-data mutation was performed for this publication.
The earlier host-specific mitigation staged two source files while SessionSifu
was already inactive and verified 1,144 recovery JSON files byte-unchanged. It
does not establish the reported hang's root cause or long-term desktop stability.

The [Snap workflow](https://github.com/tpluharik/SessionSifu/actions/runs/46986253182)
built successfully, but publication failed: Candid credentials were no longer
valid. Credential repair is an owner-side prerequisite, not a passed channel.
Windows/Chocolatey production publication remains withheld without SignPath;
macOS bundles remain ad-hoc signed/not notarized. Existing signing-key custody
is not upgraded or claimed to be isolated/encrypted by this release.
