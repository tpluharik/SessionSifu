// No real compositor, user settings, file probes, subprocesses or signals.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

const context = vm.createContext({console, Map, Set, WeakMap, WeakSet});
async function load(path, imports) {
    const module = new vm.SourceTextModule(await readFile(new URL(path, import.meta.url), 'utf8'), {context});
    await module.link(name => {
        const values = imports[name] ?? (name.startsWith('gi://') ? {default: {}} : {});
        return new vm.SyntheticModule(Object.keys(values), function () {
            for (const [key, value] of Object.entries(values)) this.setExport(key, value);
        }, {context});
    });
    await module.evaluate();
    return module.namespace;
}

const timers = new Map();
let timerId = 0;
let safe = true;
let syncCalls = 0;
class Cancellable {
    cancel() { this.cancelled = true; }
    is_cancelled() { return !!this.cancelled; }
}
const {OpenWindowsTracker} = await load('../extension/sessionsifu@local/openWindowsTracker.js', {
    'gi://Gio': {default: {Cancellable, Settings: {sync() { syncCalls++; }}}},
    'gi://GLib': {default: {
        PRIORITY_DEFAULT: 0, SOURCE_REMOVE: false,
        timeout_add(_priority, _delay, callback) { timers.set(++timerId, callback); return timerId; },
        Source: {remove(id) { timers.delete(id); }},
    }},
    './runtimeSafety.js': {mayRestoreApplications: () => safe},
    './recallActivity.js': {restoreActivity: {}},
    './restoreSession.js': {restoreSessionObject: {}},
    './utils/prefsUtils.js': {PrefsUtils: {}},
    './windowTilingSupport.js': {WindowTilingSupport: {}},
    './ui/uiHelper.js': {ignoreWindows: window => !!window.infrastructure},
    'resource:///org/gnome/shell/extensions/extension.js': {Extension: {}},
});
function makeTracker() {
    return Object.assign(Object.create(OpenWindowsTracker.prototype), {
        _windowsAboutToSaveSet: new Set(), _runningSaveCancelableMap: new Map(),
        _settings: {get_boolean: () => true}, _blacklist: new Set(),
        _log: {error(error) { throw error; }},
    });
}
const window = {get_workspace: () => ({}), get_wm_class: () => 'editor'};
const tracker = makeTracker();
let finish;
let batches = 0;
let concurrent = 0;
let maxConcurrent = 0;
let hooks = 0;
tracker._connectSignalsToCleanUpSessionFile = () => hooks++;
tracker._saveSession = {saveWindowsSessionAsync: async (windows, cancellables) => {
    batches++;
    maxConcurrent = Math.max(maxConcurrent, ++concurrent);
    assert.equal(windows.length, 1);
    assert.notEqual(cancellables, tracker._runningSaveCancelableMap, 'Batch owns stable cancellation tokens');
    await new Promise(resolve => { finish = resolve; });
    concurrent--;
    return [[true, window, '/fake', 'window.json']];
}};
function fireTimer() {
    const [id, callback] = timers.entries().next().value;
    timers.delete(id);
    callback();
}
for (let index = 0; index < 5000; index++)
    await tracker._prepareToSaveWindowSession(window);
assert.equal(timers.size, 1, 'Event storms must coalesce into one debounce');
fireTimer();
for (let index = 0; index < 5000; index++)
    await tracker._prepareToSaveWindowSession(window);
assert.equal(timers.size, 0, 'No concurrent timer/batch during slow writes');
assert.equal(batches, 1);
assert.equal(tracker._windowsAboutToSaveSet.size, 1);
finish();
await new Promise(setImmediate);
assert.equal(tracker._runningSaveCancelableMap.size, 0, 'Completed saves release native window references');
assert.equal(timers.size, 1, 'Changes during a write must not be lost');
fireTimer();
assert.equal(batches, 2);
assert.equal(maxConcurrent, 1);
tracker._destroyed = true;
tracker._windowsAboutToSaveSet.add(window);
finish();
await new Promise(setImmediate);
assert.equal(hooks, 1, 'Disabled tracker must not attach native callbacks after a late save');
assert.equal(timers.size, 0, 'Disabled tracker must not restart background work');
assert.equal(tracker._runningSaveCancelableMap.size, 0);

// Non-restorable Shell infrastructure must never reach mapping or save work.
const infrastructure = {infrastructure: true};
const filtered = makeTracker();
await filtered._prepareToSaveWindowSession(infrastructure);
filtered._connectWindowSignalsToSaveSession(infrastructure);
filtered._onWindowCreatedSaveOrUpdateWindowsMapping(null, infrastructure);
assert.equal(filtered._windowsAboutToSaveSet.size, 0);
assert.equal(timers.size, 0);

// Real window mapping is still updated, but without a blocking dconf flush.
const mappingWindow = {
    get_description: () => '0x123', get_stable_sequence: () => 123,
    get_title: () => 'Document',
};
let mapping;
filtered._windowTracker = {get_window_app: () => ({
    get_app_info: () => ({get_filename: () => '/fake/editor.desktop'}),
})};
filtered._settings = {
    get_string: () => '{}', set_string: (_key, value) => { mapping = JSON.parse(value); },
};
filtered._onWindowCreatedSaveOrUpdateWindowsMapping(null, mappingWindow);
assert.equal(mapping[0][1]['0x123'].windowStableSequence, 123);
assert.equal(syncCalls, 0, 'Window creation must never synchronously flush settings');

let probes = 0;
const files = await load('../extension/sessionsifu@local/openFiles.js', {
    'gi://Gio': {default: {
        FileQueryInfoFlags: {NOFOLLOW_SYMLINKS: 1, NONE: 0}, FileType: {REGULAR: 1},
        File: {
            new_for_uri: uri => ({get_path: () => decodeURI(uri.slice(7))}),
            new_for_path: () => ({
                enumerate_children: () => ({next_file: () => null, close() {}}),
                query_info() { probes++; throw new Error('Disconnected mount'); },
            }),
        },
    }},
    'gi://GLib': {default: {
        get_user_name: () => 'test', get_user_runtime_dir: () => '/run/user/1000',
        get_home_dir: () => '/home/test', get_user_data_dir: () => '/home/test/.local/share',
        build_filenamev: parts => parts.join('/'),
        BookmarkFile: class { load_from_file() {} get_uris() { return []; } },
    }},
});
for (const identity of ['editor.desktop', 'libreoffice-calc']) {
    const resolver = new files.OpenFileResolver();
    const paths = resolver.resolve(123, ['/usr/bin/editor', '/mnt/offline/report.odt'],
        'report.odt — Editor', identity);
    assert.equal(paths[0], '/mnt/offline/report.odt', 'Capture must retain recovery candidates without filesystem access');
}
assert.equal(probes, 0, 'Background capture must never stat argv document paths');
assert.equal(files.existingOpenFiles(['/mnt/offline/report.odt']).length, 0);
assert.equal(probes, 1, 'Restore-time file validation must remain enforced');
safe = false;
filtered._saveWindowSessionPeriodically();
assert.equal(timers.size, 0, 'Shutdown must not start saves');
console.log('Shell responsiveness: 10,000 events coalesced, one batch, no dconf flush or document-path probes; late teardown safe');
