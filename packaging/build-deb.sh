#!/bin/sh
set -eu
if [ -n "${SESSIONSIFU_UPDATE_SIGNING_KEY:-}" ]; then
    echo 'Signing keys must not be present during builds/tests. Build without the key; sign verified CI artifacts separately.' >&2
    exit 2
fi

project_dir=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
extension_dir="$project_dir/extension/sessionsifu@local"
dist_dir="$project_dir/dist"
updates_dir="$project_dir/updates"
version="3.5.38"
package="$dist_dir/sessionsifu_${version}_all.deb"
stage=$(mktemp -d /tmp/sessionsifu-package.XXXXXX)
trap 'rm -rf -- "$stage"' EXIT HUP INT TERM
chmod 0755 "$stage"

python3 -m py_compile "$project_dir/app/sessionsifu" "$project_dir/app/recall_engine.py"
python3 -m compileall -q "$project_dir/portable/sessionsifu_portable" "$project_dir/packaging/build-portable.py"
python3 -m json.tool "$extension_dir/metadata.json" >/dev/null
desktop-file-validate "$project_dir/app/org.gnome.SessionSifu.desktop"
desktop-file-validate "$project_dir/app/org.gnome.SessionSifu.Autostart.desktop"
glib-compile-schemas --strict "$extension_dir/schemas"
GSETTINGS_BACKEND=memory SESSIONSIFU_SCHEMA_DIR="$extension_dir/schemas" \
    python3 "$project_dir/tests/test_settings.py" "$project_dir"
GSETTINGS_BACKEND=memory SESSIONSIFU_SCHEMA_DIR="$extension_dir/schemas" \
    python3 "$project_dir/tests/test_distribution_security.py"

find "$extension_dir" -type f -name '*.js' -exec node --check {} \;
gjs -m "$project_dir/tests/open-files-smoke.js"
gjs -m "$project_dir/tests/runtime-safety-smoke.js"
gjs -m "$project_dir/tests/window-safety-smoke.js"
gjs -m "$project_dir/tests/restore-safety-smoke.js"
gjs -m "$project_dir/tests/recovery-archive-smoke.js" "$project_dir"
node --experimental-vm-modules "$project_dir/tests/restore-queue-smoke.mjs"
node --experimental-vm-modules "$project_dir/tests/window-tracker-lifecycle-smoke.mjs"
node --experimental-vm-modules "$project_dir/tests/shell-responsiveness-smoke.mjs"
node --experimental-vm-modules "$project_dir/tests/compositor-operations-smoke.mjs"
node --experimental-vm-modules "$project_dir/tests/layout-restore-safety-smoke.mjs"
node --experimental-vm-modules "$project_dir/tests/window-tiling-safety-smoke.mjs"
node --experimental-vm-modules "$project_dir/tests/recall-lifecycle-smoke.mjs"
node --experimental-vm-modules "$project_dir/tests/power-policy-smoke.mjs"
gjs -m "$project_dir/tests/security-smoke.js"
gjs -m "$project_dir/tests/distribution-security-smoke.js"
GIO_USE_VFS=local SESSIONSIFU_PRIVATE_BUS_TEST=1 dbus-run-session -- gjs -m "$project_dir/tests/dbus-manager-calls-smoke.js"
gjs -m "$project_dir/tests/recall-activity-smoke.js"
gjs -m "$project_dir/tests/recall-privacy-smoke.js"
mkdir -m 0700 "$stage/cache-test-runtime"
XDG_RUNTIME_DIR="$stage/cache-test-runtime" \
    gjs -m "$project_dir/tests/recall-workspace-cache-smoke.js" "$stage/cache-test-runtime"
python3 "$project_dir/tests/test_static.py" "$project_dir"
python3 "$project_dir/tests/test_portable.py"
python3 "$project_dir/tests/test_update_trust.py"
python3 "$project_dir/tests/test_recall_engine.py"
python3 "$project_dir/tests/test_audit_regressions.py"
python3 "$project_dir/tests/test_image_security.py"
python3 "$project_dir/tests/test_dependency_inputs.py"
python3 "$project_dir/tests/test_native_build.py"
python3 "$project_dir/tests/test_pillow_backport.py"
python3 "$project_dir/tools/dependency-inputs.py" --check
python3 "$project_dir/tests/test_marketplace.py"
python3 "$project_dir/tests/test_docs.py" "$project_dir"

mkdir -p "$stage/DEBIAN"
mkdir -p "$stage/usr/bin"
mkdir -p "$stage/usr/lib/sessionsifu"
mkdir -p "$stage/usr/share/applications"
mkdir -p "$stage/etc/xdg/autostart"
mkdir -p "$stage/usr/share/icons/hicolor/scalable/apps"
mkdir -p "$stage/usr/share/gnome-shell/extensions/sessionsifu@local"
mkdir -p "$stage/usr/share/glib-2.0/schemas"
mkdir -p "$stage/usr/share/sessionsifu"
mkdir -p "$stage/usr/share/sessionsifu/tessdata/configs"
mkdir -p "$stage/usr/share/doc/sessionsifu"
mkdir -p "$stage/usr/share/doc/sessionsifu/docs"

install -m 0644 "$project_dir/packaging/control" "$stage/DEBIAN/control"
install -m 0755 "$project_dir/packaging/postinst" "$stage/DEBIAN/postinst"
install -m 0755 "$project_dir/packaging/postrm" "$stage/DEBIAN/postrm"
install -m 0755 "$project_dir/app/sessionsifu" "$stage/usr/bin/sessionsifu"
install -m 0644 "$project_dir/portable/sessionsifu_portable/vault_key.py" "$stage/usr/lib/sessionsifu/vault_key.py"
install -m 0644 "$project_dir/app/recall_engine.py" "$stage/usr/lib/sessionsifu/recall_engine.py"
install -m 0644 "$project_dir/portable/sessionsifu_portable/semantic.py" "$stage/usr/lib/sessionsifu/semantic.py"
install -m 0644 "$project_dir/portable/sessionsifu_portable/restore_journal.py" "$stage/usr/lib/sessionsifu/restore_journal.py"
install -m 0644 "$project_dir/portable/sessionsifu_portable/mcp.py" "$stage/usr/lib/sessionsifu/mcp.py"
install -m 0644 "$project_dir/portable/sessionsifu_portable/capsule.py" "$stage/usr/lib/sessionsifu/capsule.py"
install -m 0644 "$project_dir/app/org.gnome.SessionSifu.desktop" "$stage/usr/share/applications/org.gnome.SessionSifu.desktop"
install -m 0644 "$project_dir/app/org.gnome.SessionSifu.Autostart.desktop" "$stage/etc/xdg/autostart/org.gnome.SessionSifu.desktop"
install -m 0644 "$project_dir/app/org.gnome.SessionSifu.svg" "$stage/usr/share/icons/hicolor/scalable/apps/org.gnome.SessionSifu.svg"
install -m 0644 "$project_dir/packaging/update-signing-public.pem" "$stage/usr/share/sessionsifu/update-signing-public.pem"
install -m 0644 "$project_dir/ocr/tessdata/ces.traineddata" "$stage/usr/share/sessionsifu/tessdata/ces.traineddata"
install -m 0644 "$project_dir/ocr/tessdata/eng.traineddata" "$stage/usr/share/sessionsifu/tessdata/eng.traineddata"
install -m 0644 "$project_dir/ocr/tessdata/configs/tsv" "$stage/usr/share/sessionsifu/tessdata/configs/tsv"
install -m 0644 "$project_dir/ocr/tessdata/LICENSE" "$stage/usr/share/sessionsifu/tessdata/LICENSE"
install -m 0644 "$project_dir/ocr/README.md" "$stage/usr/share/sessionsifu/tessdata/README.md"
install -m 0644 "$extension_dir/schemas/org.gnome.shell.extensions.sessionsifu.gschema.xml" "$stage/usr/share/glib-2.0/schemas/org.gnome.shell.extensions.sessionsifu.gschema.xml"
cp -a "$extension_dir/." "$stage/usr/share/gnome-shell/extensions/sessionsifu@local/"
(cd "$extension_dir" && zip -qr "$stage/usr/share/sessionsifu/sessionsifu@local.shell-extension.zip" .)
chmod 0644 "$stage/usr/share/sessionsifu/sessionsifu@local.shell-extension.zip"
find "$stage/usr/share/gnome-shell/extensions/sessionsifu@local" -type d -exec chmod 0755 {} \;
find "$stage/usr/share/gnome-shell/extensions/sessionsifu@local" -type f -exec chmod 0644 {} \;
install -m 0644 "$project_dir/README.md" "$stage/usr/share/doc/sessionsifu/README.md"
install -m 0644 "$project_dir/CHANGELOG.md" "$stage/usr/share/doc/sessionsifu/CHANGELOG.md"
install -m 0644 "$project_dir/CONTRIBUTING.md" "$stage/usr/share/doc/sessionsifu/CONTRIBUTING.md"
install -m 0644 "$project_dir/CODE_OF_CONDUCT.md" "$stage/usr/share/doc/sessionsifu/CODE_OF_CONDUCT.md"
install -m 0644 "$project_dir/ROADMAP.md" "$stage/usr/share/doc/sessionsifu/ROADMAP.md"
install -m 0644 "$project_dir/docs/ARCHITECTURE.md" "$stage/usr/share/doc/sessionsifu/docs/ARCHITECTURE.md"
install -m 0644 "$project_dir/docs/TROUBLESHOOTING.md" "$stage/usr/share/doc/sessionsifu/docs/TROUBLESHOOTING.md"
install -m 0644 "$project_dir/docs/SECURITY_AUDIT.md" "$stage/usr/share/doc/sessionsifu/docs/SECURITY_AUDIT.md"
install -m 0644 "$project_dir/docs/PRIVACY.md" "$stage/usr/share/doc/sessionsifu/docs/PRIVACY.md"
install -m 0644 "$project_dir/docs/RECALL_RESEARCH.md" "$stage/usr/share/doc/sessionsifu/docs/RECALL_RESEARCH.md"
install -m 0644 "$project_dir/docs/RECALL_GUIDE.md" "$stage/usr/share/doc/sessionsifu/docs/RECALL_GUIDE.md"
install -m 0644 "$project_dir/docs/RESTORE_GUIDE.md" "$stage/usr/share/doc/sessionsifu/docs/RESTORE_GUIDE.md"
install -m 0644 "$project_dir/docs/WINDOW_RULES.md" "$stage/usr/share/doc/sessionsifu/docs/WINDOW_RULES.md"
install -m 0644 "$project_dir/docs/COMPETITIVE_ANALYSIS.md" "$stage/usr/share/doc/sessionsifu/docs/COMPETITIVE_ANALYSIS.md"
install -m 0644 "$project_dir/docs/RELEASE_SECURITY.md" "$stage/usr/share/doc/sessionsifu/docs/RELEASE_SECURITY.md"
install -m 0644 "$project_dir/docs/PILLOW_BACKPORT.md" "$stage/usr/share/doc/sessionsifu/docs/PILLOW_BACKPORT.md"
install -m 0644 "$project_dir/docs/DISTRIBUTION_SECURITY.md" "$stage/usr/share/doc/sessionsifu/docs/DISTRIBUTION_SECURITY.md"
install -m 0644 "$project_dir/docs/PUBLISHING.md" "$stage/usr/share/doc/sessionsifu/docs/PUBLISHING.md"
install -m 0644 "$project_dir/docs/PERFORMANCE.md" "$stage/usr/share/doc/sessionsifu/docs/PERFORMANCE.md"
install -m 0644 "$project_dir/docs/STABILITY_AUDIT.md" "$stage/usr/share/doc/sessionsifu/docs/STABILITY_AUDIT.md"
install -m 0644 "$project_dir/docs/SANDBOXED_WORKSPACES.md" "$stage/usr/share/doc/sessionsifu/docs/SANDBOXED_WORKSPACES.md"
install -m 0644 "$project_dir/docs/README.md" "$stage/usr/share/doc/sessionsifu/docs/README.md"
install -m 0644 "$project_dir/SECURITY.md" "$stage/usr/share/doc/sessionsifu/SECURITY.md"
install -m 0644 "$project_dir/NOTICE" "$stage/usr/share/doc/sessionsifu/NOTICE"
install -m 0644 "$extension_dir/LICENSE" "$stage/usr/share/doc/sessionsifu/copyright"
find "$stage" -type d -exec chmod 0755 {} \;

mkdir -p "$dist_dir"
dpkg-deb --build --root-owner-group "$stage" "$package"
python3 "$project_dir/tests/test_user_update_package.py" "$project_dir" "$package"
python3 "$project_dir/tests/test_release_manifests.py" "$project_dir" "$package"
python3 "$project_dir/packaging/create-artifact-sbom.py" \
    --version "$version" --name "SessionSifu-$version-GNOME-Debian" \
    --deb "$package" --output "$dist_dir/SessionSifu-$version-GNOME-Debian.spdx.json"
printf '%s\n' "$package"
