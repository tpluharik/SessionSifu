'use strict';

import Gio from 'gi://Gio';
import GLib from 'gi://GLib';

import * as Log from './utils/log.js';


export const OPEN_FILE_LIMIT = 32;
export const OPEN_FD_SCAN_LIMIT = 128;
export const RECENT_FILE_SCAN_LIMIT = 512;

export function isLibreOffice(identity, command = []) {
    return /libreoffice|(^|[\/\n ])soffice(?:\.bin)?(?=$|[\n ])/i.test(
        `${identity ?? ''}\n${String(command?.[0] ?? '')}`);
}

export function normalizedDocumentPath(path) {
    return GLib.canonicalize_filename?.(path, null) ?? path;
}

// A shared process's argv and descriptors are candidates, not ownership proof.
// Prefer an unambiguous full basename; extension-less LibreOffice titles are
// accepted only at the start of the document title, never as substrings.
export function documentFilesForWindow(paths, title) {
    if (typeof title !== 'string') return [];
    const clean = title.replace(/^[*•]\s*/, '');
    const candidates = [...new Set(paths.filter(path => typeof path === 'string' &&
        path.startsWith('/')).map(normalizedDocumentPath))];
    const matches = (name) => clean === name ||
        [' — ', ' – ', ' - '].some(separator => clean.startsWith(name + separator));
    const exact = candidates.filter(path => matches(path.split('/').pop()));
    if (exact.length) return exact.length === 1 ? exact : [];
    const short = candidates.filter(path => {
        const name = path.split('/').pop().replace(/\.[^.]+$/, '');
        return name.length >= 3 && matches(name);
    });
    return short.length === 1 ? short : [];
}

export function sessionDocumentFiles(session) {
    const files = Array.isArray(session?.open_files) ? session.open_files : [];
    return isLibreOffice(`${session?.desktop_file_id ?? ''}\n${session?.wm_class ?? ''}`, session?.cmd)
        ? documentFilesForWindow(files, session.window_title) : files;
}

export function appInfoRestoresOwnContent(appInfo) {
    if (!appInfo)
        return false;
    // Use desktop metadata, never a window title or the user's document path.
    // Browsers advertise PDF/HTML support too, but replaying those files can
    // duplicate tabs that their own session recovery has already restored.
    try {
        if ((appInfo.get_categories?.() ?? '').split(';').includes('WebBrowser'))
            return true;
        const identity = [
            appInfo.get_id?.() ?? '',
            String(appInfo.get_executable?.() ?? '').split('/').pop(),
        ].join('\n').toLowerCase();
        return /(^|[\n._ -])(firefox|librewolf|waterfox|floorp|zen-browser|chromium|chrome|brave|vivaldi|msedge|microsoft-edge|edge|epiphany|falkon)(?=$|[\n._ -])/.test(identity);
    } catch (_error) {
        return false;
    }
}

export function appInfoSupportsDocumentFiles(appInfo) {
    try {
        if (appInfoRestoresOwnContent(appInfo))
            return false;
        if (!appInfo || (!appInfo.supports_files() && !appInfo.supports_uris()))
            return false;

        const supportedTypes = appInfo.get_supported_types() ?? [];
        return supportedTypes.some(contentType =>
            typeof contentType === 'string' && contentType.length > 0 &&
            !contentType.startsWith('x-scheme-handler/'));
    } catch (_error) {
        return false;
    }
}

function allowedRoots() {
    const username = GLib.get_user_name();
    const runtime = GLib.get_user_runtime_dir();
    return [
        GLib.get_home_dir(),
        `/media/${username}`,
        `/run/media/${username}`,
        '/mnt',
        runtime ? GLib.build_filenamev([runtime, 'gvfs']) : null,
    ].filter(root => root);
}

function pathIsInside(path, root) {
    return path === root || path.startsWith(`${root}/`);
}

export function isCandidatePath(path, allowHidden = false) {
    if (typeof path !== 'string' || !path.startsWith('/') ||
        path.endsWith(' (deleted)') || /[\u0000-\u001f]/.test(path))
        return false;

    const roots = allowedRoots();
    if (!roots.some(root => pathIsInside(path, root)))
        return false;

    const home = GLib.get_home_dir();
    if (!allowHidden && pathIsInside(path, home)) {
        const relative = path.slice(home.length).replace(/^\/+/, '');
        if (relative.split('/').some(part => part.startsWith('.')))
            return false;
    }

    return true;
}

export function isReadableRegularFile(path) {
    try {
        const info = Gio.File.new_for_path(path).query_info(
            'standard::type,access::can-read',
            Gio.FileQueryInfoFlags.NONE,
            null);
        return info.get_file_type() === Gio.FileType.REGULAR &&
            info.get_attribute_boolean('access::can-read');
    } catch (_error) {
        return false;
    }
}

export function listOpenFiles(pid) {
    if (!Number.isInteger(pid) || pid <= 0)
        return [];

    const paths = [];
    const seen = new Set();
    let inspected = 0;
    const directory = Gio.File.new_for_path(`/proc/${pid}/fd`);
    let enumerator = null;
    try {
        enumerator = directory.enumerate_children(
            'standard::name,standard::symlink-target',
            Gio.FileQueryInfoFlags.NOFOLLOW_SYMLINKS,
            null);
        let info;
        while (paths.length < OPEN_FILE_LIMIT && inspected < OPEN_FD_SCAN_LIMIT &&
            (info = enumerator.next_file(null))) {
            inspected++;
            const target = info.get_symlink_target();
            // The descriptor already proves that the process has this path open.
            // Avoid a second, potentially remote filesystem probe in GNOME Shell;
            // restore-time validation still rejects paths that are no longer files.
            if (!isCandidatePath(target) || seen.has(target))
                continue;
            seen.add(target);
            paths.push(target);
        }
    } catch (error) {
        Log.Log.getDefault().debug(`Could not inspect open files for process ${pid}: ${error.message}`);
    } finally {
        try {
            enumerator?.close(null);
        } catch (_error) {
        }
    }
    return paths.sort((a, b) => a.localeCompare(b));
}

export function pathFromArgument(argument) {
    if (typeof argument !== 'string')
        return null;
    if (argument.startsWith('file://'))
        return Gio.File.new_for_uri(argument).get_path();
    return argument.startsWith('/') ? argument : null;
}

export function commandLineFiles(commandLine, validateFiles = true) {
    if (!Array.isArray(commandLine))
        return [];

    const result = [];
    const seen = new Set();
    for (const argument of commandLine.slice(1)) {
        if (result.length >= OPEN_FILE_LIMIT)
            break;
        const path = pathFromArgument(argument);
        if (!isCandidatePath(path, true) || seen.has(path) ||
            (validateFiles && !isReadableRegularFile(path)))
            continue;
        seen.add(path);
        result.push(path);
    }
    return result;
}

function loadRecentFiles() {
    const bookmarkFile = new GLib.BookmarkFile();
    const path = GLib.build_filenamev([
        GLib.get_user_data_dir(),
        'recently-used.xbel',
    ]);
    try {
        bookmarkFile.load_from_file(path);
    } catch (error) {
        Log.Log.getDefault().debug(`Could not load recent files: ${error.message}`);
        return [];
    }

    const result = [];
    for (const uri of bookmarkFile.get_uris().slice(-RECENT_FILE_SCAN_LIMIT)) {
        try {
            const file = Gio.File.new_for_uri(uri);
            const filePath = file.get_path();
            // recently-used.xbel can contain slow or disconnected remote paths.
            // Keep this scan metadata-only and validate the selected path at restore.
            if (!isCandidatePath(filePath, true))
                continue;
            result.push({
                path: filePath,
                basename: GLib.path_get_basename(filePath),
                modified: bookmarkFile.get_modified_date_time(uri)?.to_unix() ?? 0,
            });
        } catch (_error) {
        }
    }
    return result.sort((a, b) => b.modified - a.modified);
}

export function recentFileForWindow(recentFiles, windowTitle) {
    if (!Array.isArray(recentFiles) || typeof windowTitle !== 'string')
        return null;
    return recentFiles.find(item =>
        typeof item?.basename === 'string' && item.basename.length >= 3 &&
        windowTitle.includes(item.basename))?.path ?? null;
}

export const OpenFileResolver = class {
    constructor() {
        this.reset();
    }

    reset() {
        this._descriptorFilesByPid = new Map();
        this._recentFiles = null;
    }

    resolve(pid, commandLine, windowTitle, identity = '') {
        if (!this._descriptorFilesByPid.has(pid))
            this._descriptorFilesByPid.set(pid, listOpenFiles(pid));

        if (isLibreOffice(identity, commandLine)) {
            const observed = documentFilesForWindow(this._descriptorFilesByPid.get(pid), windowTitle);
            if (observed.length) return observed;
            this._recentFiles ??= loadRecentFiles();
            return documentFilesForWindow([
                ...this._descriptorFilesByPid.get(pid),
                ...commandLineFiles(commandLine, false),
                ...this._recentFiles.map(item => item.path),
            ], windowTitle);
        }
        const candidates = [
            ...this._descriptorFilesByPid.get(pid),
            // Capture candidates without stat/access probes: an argv can name
            // a disconnected FUSE/NFS path. Restore validates files separately.
            ...commandLineFiles(commandLine, false),
        ];
        if (typeof windowTitle === 'string' && windowTitle.length) {
            this._recentFiles ??= loadRecentFiles();
            const recent = recentFileForWindow(this._recentFiles, windowTitle);
            if (recent)
                candidates.push(recent);
        }

        return [...new Set(candidates)].slice(0, OPEN_FILE_LIMIT);
    }
};

export function existingOpenFiles(paths) {
    if (!Array.isArray(paths))
        return [];

    const result = [];
    const seen = new Set();
    for (const path of paths) {
        if (result.length >= OPEN_FILE_LIMIT)
            break;
        if (!isCandidatePath(path, true) || seen.has(path) || !isReadableRegularFile(path))
            continue;
        seen.add(path);
        result.push(path);
    }
    return result;
}
