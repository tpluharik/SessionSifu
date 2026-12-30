// Exercise the real queue methods without launching apps in the host desktop.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {createHash} from 'node:crypto';

const base = new URL('../extension/sessionsifu@local/', import.meta.url);
let now = 0;
let safe = true;
let files = [];
const removed = [];
const recoveryArchives = new Map();
let restoreBusy = 0;
const timers = new Map();
let timerId = 0;
const context = vm.createContext({
    console, Date, Map, Set, JSON, TextDecoder,
    global: {notify_error() {}, workspace_manager: {n_workspaces: 2},
        create_app_launch_context: () => ({})}, logError() {},
});
const safety = new vm.SourceTextModule(await readFile(new URL('restoreSafety.js', base), 'utf8'), {context});
await safety.link(() => { throw Error('Unexpected dependency'); });
await safety.evaluate();
const stubs = {
    'gi://Shell': {default: {AppState: {STOPPED: 0, STARTING: 1, RUNNING: 2}}},
    'gi://GioUnix': {default: {DesktopAppInfo: {new_from_filename: () => null}}},
    'gi://Gio': {default: {Settings: {sync() {}}, FileQueryInfoFlags: {NOFOLLOW_SYMLINKS: 0},
        FileCreateFlags: {PRIVATE: 1, REPLACE_DESTINATION: 2},
        FileType: {REGULAR: 1}, File: {new_for_path: path => ({path,
            query_exists: () => recoveryArchives.has(path),
            replace_contents_bytes_async: (bytes, _etag, _backup, _flags, _cancel, callback) => {
                recoveryArchives.set(path, bytes); callback({replace_contents_finish: () => true}, {});
            },
            query_info: () => ({get_file_type: () => 1, get_attribute_boolean: () => true}),
        })}}},
    'gi://GLib': {default: {get_monotonic_time: () => now, build_filenamev: parts => parts.join('/'),
        mkdir_with_parents: () => 0, Bytes: class {constructor(bytes) {return bytes;}},
        ChecksumType: {SHA256: 1}, compute_checksum_for_string: (_type, value) =>
            createHash('sha256').update(value).digest('hex'),
        get_home_dir: () => '/synthetic', get_user_name: () => 'test',
        get_user_runtime_dir: () => null,
        timeout_add: (_priority, delay, callback) => {
            timers.set(++timerId, {delay, callback}); return timerId;
        },
        Source: {remove: id => timers.delete(id)},
    }},
    './utils/fileUtils.js': {
        current_session_path: '/state',
        listAllSessions: async (_path, _recursive, callback) => {
            for (const file of files) callback(file, {get_content_type: () => 'application/json'});
        },
        getJsonObj: bytes => JSON.parse(new TextDecoder().decode(bytes)),
        removeFile: path => removed.push(path),
    }, './utils/log.js': {},
    './utils/prefsUtils.js': {PrefsUtils: {}}, './utils/subprocessUtils.js': {},
    './utils/dateUtils.js': {get_current_time: () => 0}, './utils/stringUtils.js': {},
    './moveSession.js': {}, './runtimeSafety.js': {mayRestoreApplications: () => safe},
    './compositorOperations.js': {compositorOperations: {run: (operation, mayRun) =>
        Promise.resolve(mayRun() ? operation() : false)}},
    './recallActivity.js': {restoreActivity: {
        begin: () => restoreBusy++, end: () => restoreBusy--,
    }},
    './windowSafety.js': {MAX_WORKSPACE_INDEX: 32,
        launchWorkspaceIndex: (index, count) => Number.isInteger(index) &&
            index >= 0 && index < count ? index : -1},
};
const source = new vm.SourceTextModule(await readFile(new URL('restoreSession.js', base), 'utf8'), {context});
const scheduling = new vm.SourceTextModule(await readFile(new URL('restoreScheduling.js', base), 'utf8'), {context});
await scheduling.link(() => { throw Error('Unexpected scheduling dependency'); });
await scheduling.evaluate();
const openFiles = new vm.SourceTextModule(await readFile(new URL('openFiles.js', base), 'utf8'), {context});
await openFiles.link(name => {
    const exports = stubs[name];
    assert.ok(exports, `Missing open-files stub ${name}`);
    return new vm.SyntheticModule(Object.keys(exports), function () {
        for (const [key, value] of Object.entries(exports)) this.setExport(key, value);
    }, {context});
});
await source.link(async name => {
    if (name === './restoreSafety.js') return safety;
    if (name === './restoreScheduling.js') return scheduling;
    if (name === './openFiles.js') return openFiles;
    const exports = stubs[name];
    assert.ok(exports, `Missing stub ${name}`);
    return new vm.SyntheticModule(Object.keys(exports), function () {
        for (const [key, value] of Object.entries(exports)) this.setExport(key, value);
    }, {context});
});
await source.evaluate();
const {RestoreSession, restoreSessionObject} = source.namespace;
const make = (values = {}) => {
    const state = new Map(Object.entries(values));
    const restorer = Object.create(RestoreSession.prototype);
    Object.assign(restorer, {
        _settings: {
            get_string: key => state.get(key) ?? '', get_int64: key => state.get(key) ?? 0,
            set_string: (key, value) => state.set(key, value),
            set_int64: (key, value) => state.set(key, value),
        },
        _log: {info() {}, warn() {}, error() {}, debug() {}}, _destroyed: false,
    });
    return {restorer, state};
};

// A legacy timestamp from yesterday must not prevent a normal login today.
const yesterday = Math.floor(Date.now() / 1000) - 22 * 3600;
let {restorer, state} = make({'last-automatic-restore-attempt': yesterday});
let called = false;
assert.equal(await restorer._runRestore(async () => { called = true; return true; }, true), true);
assert.ok(called);
assert.equal(state.get('last-automatic-restore-attempt'), 0);

// Recent failures pause auto, but manual recovery remains possible.
({restorer, state} = make({
    'last-automatic-restore-attempt': Math.floor(Date.now() / 1000) - 20,
    'restore-active-application': 'bad.desktop',
}));
called = false;
assert.equal(await restorer._runRestore(async () => { called = true; return true; }, true), false);
assert.equal(called, false);
assert.match(state.get('restore-progress'), /paused/);
assert.equal(await restorer._runRestore(async () => true, false), true);

// All application groups survive planning; only the interrupted app is held.
restorer._defaultAppSystem = {lookup_app: () => ({get_app_info: () => ({should_show: () => true})})};
const entries = Array.from({length: 9}, (_, index) => ({sessionConfig: {
    desktop_file_id: index === 0 ? 'bad.desktop' : `app-${index}.desktop`, windows_count: 1,
}}));
assert.equal(restorer._automaticRestorePlan(entries, true).groups.length, 8);
assert.equal(restorer._automaticRestorePlan(entries, false).groups.length, 9);

// Login autostart owns automatic launch, while an explicit manual restore may
// still recover the application on demand.
restorer._autostartTargets = {
    desktopIds: new Set(['io.github.tpluharik.powersifu.desktop']),
    executables: new Set(['powersifu']),
};
restorer._defaultAppSystem = {lookup_app: () => ({get_app_info: () => ({
    should_show: () => true, get_executable: () => '/opt/powersifu',
})})};
const autostartEntry = [{sessionConfig: {
    desktop_file_id: 'io.github.tpluharik.PowerSifu.desktop', windows_count: 1,
}}];
assert.equal(restorer._automaticRestorePlan(autostartEntry, true).groups.length, 0);
assert.equal(restorer._automaticRestorePlan(autostartEntry, false).groups.length, 1);

// A competing restore cannot clear or replace the active window mapping.
let finish;
const first = make().restorer;
const pending = first._runRestore(() => new Promise(resolve => { finish = resolve; }), false);
assert.equal(restoreBusy, 1, 'Restore activity must cover waiting as well as launches');
const map = restoreSessionObject.restoringApps;
const second = make().restorer;
assert.equal(await second._runRestore(async () => true, false), false);
assert.equal(restoreSessionObject.restoringApps, map);
assert.equal(restoreBusy, 1, 'Rejected overlapping request must not change activity');
finish(true);
await pending;
assert.equal(restoreSessionObject.activeRestorer, null);
assert.equal(restoreBusy, 0);

// Readiness has a real deadline, failed apps do not stall the next app.
({restorer, state} = make());
restorer._heldApplications = {};
restorer._timedOutApps = new Set();
restorer._restoreOneSession = async () => [true, false];
restorer._moveSession = {moveWindowsByShellApp: async () => true};
restorer._waitBeforeNextRestore = async milliseconds => { now += milliseconds * 1000; return safe; };
restorer._waitForRestoreEvent = async (_app, milliseconds) => { now += milliseconds * 1000; return safe; };
const testApps = new Map();
restorer._defaultAppSystem = {lookup_app: id => {
    if (!testApps.has(id)) testApps.set(id, {
    get_state: () => id === 'slow.desktop' ? 1 : 2,
    get_windows: () => id === 'slow.desktop' ? [] : [{}],
    });
    return testApps.get(id);
}};
const slowApp = restorer._defaultAppSystem.lookup_app('slow.desktop');
restoreSessionObject.restoringApps.set(slowApp, {saved_window_sessions: []});
assert.equal((await restorer._restoreQueuedEntry({desktop_file_id: 'slow.desktop'}))[0], false);
assert.equal(restoreSessionObject.restoringApps.has(slowApp), false,
    'Timed-out launches must not retain late window callbacks');

assert.equal(now, 30000000);
assert.equal((await restorer._restoreQueuedEntry({desktop_file_id: 'ready.desktop'}))[0], true);
assert.equal((await restorer._restoreQueuedEntry({desktop_file_id: 'slow.desktop'}))[0], false);

// A running app whose layout could not be applied must retain its record.
restorer._moveSession = {moveWindowsByShellApp: async () => false};
assert.equal((await restorer._restoreQueuedEntry({desktop_file_id: 'unmatched.desktop'}))[0], false);

let layoutAttempts = 0;
restorer._moveSession = {moveWindowsByShellApp: async () => ++layoutAttempts === 3};
assert.equal((await restorer._restoreQueuedEntry({desktop_file_id: 'late-layout.desktop'}))[0], true);
assert.equal(layoutAttempts, 3, 'Wait for late document titles and WM_CLASS before retiring records');

// Errors release the queue lock and keep an actionable failure status.
({restorer, state} = make());
assert.equal(await restorer._runRestore(async () => { throw Error('test'); }, false), false);
assert.equal(restoreSessionObject.activeRestorer, null);
assert.match(state.get('restore-progress'), /failed/);
assert.equal(restoreBusy, 0, 'Restore activity must stop on errors');

// Exercise the complete previous-desktop loop, including more than 32 records,
// failed entries, and a record rewritten by the live tracker during restore.
files = Array.from({length: 45}, (_, index) => ({
    index, get_path: () => `/state/${index}.json`,
    get_parent: () => ({get_path: () => '/state/apps'}),
    query_info: () => ({get_modification_date_time: () => ({to_unix: () => index})}),
}));
({restorer, state} = make());
restorer._defaultAppSystem = {lookup_app: () => ({get_app_info: () => ({should_show: () => true})})};
const processed = [];
restorer._loadSessionContents = async file => new TextEncoder().encode(JSON.stringify({
    desktop_file_id: `app-${file.index}.desktop`, windows_count: 1,
    window_title: file.index === 10 && processed.includes(file.index) ? 'New state' : 'Saved state',
}));
restorer._restoreQueuedEntry = async config => {
    const index = Number(config.desktop_file_id.match(/\d+/)[0]);
    processed.push(index);
    return [index !== 20, false];
};
restorer._waitBeforeNextRestore = async () => true;
assert.equal(await restorer.restorePreviousSession(true, false), true);
assert.equal(processed.length, 45);
assert.equal(removed.length, 43);
assert.ok(!removed.includes('/state/20.json'), 'Failed record must remain');
assert.ok(!removed.includes('/state/10.json'), 'Newer live state must remain');
assert.match(state.get('restore-progress'), /1 records retained/);
processed.length = 0;
removed.length = 0;
state.set('last-automatic-restore-attempt', yesterday);
assert.equal(await restorer.restorePreviousSession(true, true), true);
assert.equal(processed.length, 45, 'Automatic recovery must finish every eligible group too');
assert.equal(state.get('last-automatic-restore-attempt'), 0);

// Test the real scheduler: elapsed readiness counts toward pacing, but fixed
// compositor-settle waits and a larger user-configured interval remain intact.
({restorer, state} = make());
restorer._pendingRestoreDelays = new Map();
restorer._restore_session_interval = 1000;
restorer._entryStartedAt = 0;
now = 1750000;
let pacing = restorer._waitBeforeNextRestore(8000);
assert.equal(timers.get(timerId).delay, 6250);
timers.get(timerId).callback();
assert.equal(await pacing, true);
assert.equal(restorer._pendingRestoreDelays.size, 0);
now = 30000000;
const previousTimerId = timerId;
assert.equal(await restorer._waitBeforeNextRestore(8000), true);
assert.equal(timerId, previousTimerId, 'Slow readiness must not add another eight seconds');
pacing = restorer._waitBeforeNextRestore(1000, true);
assert.equal(timers.get(timerId).delay, 1000, 'Fixed settle delay must not shrink');
timers.get(timerId).callback();
await pacing;
restorer._restore_session_interval = 40000;
pacing = restorer._waitBeforeNextRestore(8000);
assert.equal(timers.get(timerId).delay, 10000, 'Keep user-selected pacing');
timers.get(timerId).callback();
await pacing;

// Stopping the integration cancels pending waits without starting another app.
({restorer, state} = make());
let moveCancelled = false;
restorer._pendingRestoreDelays = new Map();
restorer._moveSession = {destroy: () => { moveCancelled = true; }};
restorer.cancel();
assert.ok(moveCancelled);
assert.equal(restorer._destroyed, true);
assert.match(state.get('restore-progress'), /interrupted/);
assert.equal(await restorer._runRestore(async () => true, false), false);
// Exercise the actual launch boundary, not only the pure index helper.
({restorer, state} = make());
restorer._launchedFilesByApp = new Map();
restorer._restoredApps = new Map();
restorer._appIsRunning = () => false;
restorer._getProperGpuPref = () => 0;
let launchWorkspace;
const launchApp = {get_app_info: () => ({}),
    launch: (_timestamp, workspace) => { launchWorkspace = workspace; return true; }};
assert.equal(restorer.launch(launchApp, 30)[0], true);
assert.equal(launchWorkspace, -1, 'Missing workspace must not enter native launch');
assert.equal(restorer.launch(launchApp, 1)[0], true);
assert.equal(launchWorkspace, 1);
safe = false;
assert.equal(restorer.launch(launchApp, 0)[0], false);
assert.equal(launchWorkspace, 1, 'Shutdown must prevent native launch');

// Actual launch + actual browser policy: no replay, including saved documents
// left in older snapshots. STARTING is reused even with an empty running list.
safe = true;
({restorer, state} = make());
Object.assign(restorer, {_launchedFilesByApp: new Map(), _restoredApps: new Map(),
    _defaultAppSystem: {get_running: () => []}, _getProperGpuPref: () => 0});
let browserState = 0;
let browserLaunches = 0;
let documentLaunches = 0;
const browser = {
    get_id: () => 'firefox_firefox.desktop', get_name: () => 'Firefox',
    get_state: () => browserState,
    get_app_info: () => ({get_id: () => 'firefox_firefox.desktop',
        supports_files: () => true, supports_uris: () => true,
        get_supported_types: () => ['application/pdf', 'text/html'],
        launch: () => { documentLaunches++; return true; }}),
    launch: () => { browserLaunches++; browserState = 1; return true; },
};
const documents = ['/synthetic/already-recovered.pdf', '/synthetic/already-recovered.html'];
assert.equal(restorer.launch(browser, 0, documents)[0], true);
assert.equal(browserLaunches, 1);
assert.equal(documentLaunches, 0);
assert.equal(restorer.launch(browser, 0, documents)[1], true, 'Reuse STARTING browser');
restorer._restoredApps.set(browser, {});
browserState = 2;
assert.equal(restorer.launch(browser, 1, documents)[1], true, 'Reuse previous launch');
assert.equal(browserLaunches, 1, 'Multiple saved browser windows must launch once');
assert.equal(documentLaunches, 0, 'Do not reopen tabs recovered by Firefox');
const reopenedFiles = [];
const editor = {get_id: () => 'editor.desktop', get_name: () => 'Editor', get_state: () => 2,
    get_app_info: () => ({get_id: () => 'editor.desktop', supports_files: () => true,
        supports_uris: () => false, get_supported_types: () => ['text/plain'],
        launch: files => { reopenedFiles.push(...files.map(file => file.path)); return true; }}),
};
assert.equal(restorer.launch(editor, 0, ['/synthetic/first.txt'])[0], true);
restorer._restoredApps.set(editor, {});
assert.equal(restorer.launch(editor, 0, ['/synthetic/first.txt', '/synthetic/second.txt'])[0], true);
assert.deepEqual(reopenedFiles, ['/synthetic/first.txt', '/synthetic/second.txt'],
    'Document editors must still reopen files once, including additional saved documents');

// File preparation is bounded, cancellation stops new reads, and completion
// order never reorders the restore plan.
const {loadRestoreEntries, groupRestoreEntries} = scheduling.namespace;
let inFlight = 0;
let peak = 0;
const readers = [];
const loads = loadRestoreEntries([0, 1, 2, 3, 4], file => new Promise(resolve => {
    inFlight++;
    peak = Math.max(peak, inFlight);
    readers[file] = () => { inFlight--; resolve({file}); };
}), () => true, 2);
assert.equal(peak, 2);
readers[1]();
await new Promise(resolve => setImmediate(resolve));
readers[2]();
await new Promise(resolve => setImmediate(resolve));
readers[0]();
await new Promise(resolve => setImmediate(resolve));
readers[4](); readers[3]();
assert.deepEqual(Array.from(await loads, entry => entry.file), [0, 1, 2, 3, 4]);
assert.equal(peak, 2);
let loadCalls = 0;
let keepLoading = true;
await loadRestoreEntries([1, 2, 3, 4], async file => {
    loadCalls++; keepLoading = false; return {file};
}, () => keepLoading);
assert.equal(loadCalls, 1, 'Cancellation must stop scheduling new file reads');
const grouped = groupRestoreEntries([
    {sessionConfig: {id: 'a', order: 0}}, {sessionConfig: {id: 'b', order: 1}},
    {sessionConfig: {id: 'a', order: 2}},
], session => session.id);
assert.deepEqual(Array.from(grouped, group => Array.from(group, e => e.sessionConfig.order)), [[0, 2], [1]]);

// Real signal wait: events wake immediately, handlers/timers are released, and
// cancellation, shutdown and unsupported signals retain safe behavior.
({restorer, state} = make());
const listeners = new Map();
let signalId = 0;
const signalledApp = {
    connect: (signal, callback) => { listeners.set(++signalId, {signal, callback}); return signalId; },
    disconnect: id => listeners.delete(id), get_windows: () => [],
};
const signalWait = restorer._waitForRestoreEvent(signalledApp, 1000);
const readinessTimer = timerId;
assert.equal(listeners.size, 2);
listeners.values().next().value.callback();
assert.equal(await signalWait, true);
assert.equal(listeners.size, 0);
assert.equal(restorer._pendingReadinessWaits.size, 0);
assert.equal(timers.has(readinessTimer), false, 'Event completion must cancel the fallback timer');
const cancelWait = restorer._waitForRestoreEvent(signalledApp, 1000);
restorer.cancel();
assert.equal(await cancelWait, false);
assert.equal(listeners.size, 0);
({restorer, state} = make());
const closingWindow = {connect: signalledApp.connect, disconnect: signalledApp.disconnect};
const closingWait = restorer._waitForRestoreEvent({...signalledApp, get_windows: () => [closingWindow]}, 1000);
const closingSignal = [...listeners.values()].find(item => item.signal === 'unmanaging');
assert.ok(closingSignal);
closingSignal.callback();
assert.equal(await closingWait, true);
assert.equal(listeners.size, 0, 'Unmanaging releases all listeners before native disposal');
({restorer, state} = make());
const fallback = restorer._waitForRestoreEvent({connect() { throw Error('unsupported'); },
    get_windows() { throw Error('disposed'); }}, 1000);
timers.get(timerId).callback();
assert.equal(await fallback, true);
safe = false;
assert.equal(await restorer._waitForRestoreEvent(signalledApp, 1000), false);
safe = true;

// Launch acceptance never waits for readiness or retires a record. Ready
// layouts share elapsed retry time, with independent per-entry deadlines.
({restorer, state} = make());
restorer._heldApplications = {};
restorer._timedOutApps = new Set();
restorer._deferredLayouts = [];
restorer._restoreOneSession = async () => [true, true];
restorer._defaultAppSystem = {lookup_app: () => ({get_state: () => 2, get_windows: () => [{}]})};
restorer._moveSession = {moveWindowsByShellApp: async () => false};
restorer._waitBeforeNextRestore = async delay => { now += delay * 1000; return safe; };
restorer._waitForRestoreEvent = async (_app, delay) => { now += delay * 1000; return safe; };
now = 0;
for (let i = 0; i < 5; i++) {
    const result = await restorer._restoreQueuedEntry({desktop_file_id: 'late.desktop'}, {deferLayout: true});
    assert.equal(result[0], false);
    assert.equal(result[2], true);
}
assert.equal(now, 0, 'Launch phase must not wait for readiness or attempt layout');
const retryStarted = now;
restorer._retained = 0;
let retired = 0;
await restorer._reconcileDeferredLayouts(async () => retired++);
assert.equal(now - retryStarted, 11000000, 'One-second settle plus ten-second layout budget');
assert.equal(restorer._retained, 5);
assert.equal(retired, 0);
const lateConfig = {desktop_file_id: 'late.desktop', moved: true};
restorer._deferredLayouts = [{app: {}, sessionConfig: lateConfig}];
await restorer._reconcileDeferredLayouts(async config => { assert.equal(config, lateConfig); retired++; });
assert.equal(retired, 1, 'An event-completed layout may now retire its own record');

// Actual named-session pipeline: preregister expected windows once, reuse apps
// without eight-second per-window gaps, and keep eight seconds between native
// launches even when the next app is already known by the plan.
({restorer, state} = make());
Object.assign(restorer, {_restore_session_interval: 1000,
    _restoredApps: new Map(), _launchedFilesByApp: new Map(), _cmdAppIdMap: new Map(),
    _getProperGpuPref: () => 0});
const appStates = new Map([['a.desktop', 2], ['b.desktop', 2]]);
const nativeLaunchTimes = [];
const apps = new Map([...appStates].map(([id]) => [id, {
    get_id: () => id, get_name: () => id, get_state: () => appStates.get(id),
    get_windows: () => appStates.get(id) === 2 ? [{}] : [], get_app_info: () => ({}),
    launch: () => {
        assert.equal(state.get('restore-active-application'), id,
            'The actual launch must own the checkpoint after any earlier callback');
        nativeLaunchTimes.push(now); appStates.set(id, 2); return true;
    },
}]));
restorer._defaultAppSystem = {lookup_app: id => apps.get(id), get_running: () => []};
const order = [];
restorer._moveSession = {moveWindowsByShellApp: async (app, configs) => {
    const mapping = restoreSessionObject.restoringApps.get(app);
    assert.equal(mapping.saved_window_sessions.length, 3, 'Register the whole application group once');
    order.push(configs[0].order);
    configs[0].moved = true;
    return true;
}};
const namedRecords = Array.from({length: 6}, (_, order) => ({
    desktop_file_id: order % 2 ? 'b.desktop' : 'a.desktop', order,
}));
restorer._loadSessionContents = async () => new TextEncoder().encode(JSON.stringify({
    x_session_config_objects: namedRecords,
}));
restorer._waitBeforeNextRestore = async function (minimum = 1000, fixed = false) {
    const delay = fixed ? minimum : safety.namespace.remainingRestoreDelay(
        Math.max(minimum, this._restore_session_interval), this._entryStartedAt, now);
    now += delay * 1000;
    return safe && !this._destroyed;
};
restorer._waitForRestoreEvent = async (_app, delay) => { now += delay * 1000; return safe; };
now = 0;
assert.equal(await restorer.restoreSessionFromFile('/named'), true);
assert.deepEqual(order, [0, 2, 4, 1, 3, 5]);
assert.equal(now, 6000000, 'Five one-second launch gaps plus one shared settle second');
assert.equal(nativeLaunchTimes.length, 0);
order.length = 0;
appStates.set('a.desktop', 0); appStates.set('b.desktop', 0);
now = 0;
const queueBoundary = stubs['./compositorOperations.js'].compositorOperations;
const originalRun = queueBoundary.run;
queueBoundary.run = (operation, mayRun) => {
    state.set('restore-active-application', 'earlier-callback.desktop');
    return originalRun(operation, mayRun);
};
assert.equal(await restorer.restoreSessionFromFile('/named'), true);
queueBoundary.run = originalRun;
assert.equal(nativeLaunchTimes.length, 2);
assert.ok(nativeLaunchTimes[1] - nativeLaunchTimes[0] >= 8000000,
    'Actual application launches retain the conservative safety gap');
assert.equal(restoreSessionObject.restoringApps.size, 0, 'No late callbacks survive completion');

// Additional document requests use the launch gate too, even in a running app.
const documentApp = apps.get('a.desktop');
documentApp.get_app_info = () => ({get_id: () => 'editor.desktop', supports_files: () => true,
    get_supported_types: () => ['text/plain'], launch: () => { nativeLaunchTimes.push(now); return true; }});
const docRecords = [0, 1, 2].map(order => ({desktop_file_id: 'a.desktop', order,
    open_files: [`/synthetic/document-${order}.txt`]}));
restorer._loadSessionContents = async () => new TextEncoder().encode(JSON.stringify({x_session_config_objects: docRecords}));
appStates.set('a.desktop', 2);
nativeLaunchTimes.length = 0;
now = 0;
assert.equal(await restorer.restoreSessionFromFile('/documents'), true);
assert.equal(nativeLaunchTimes.length, 3);
for (let index = 1; index < nativeLaunchTimes.length; index++)
    assert.ok(nativeLaunchTimes[index] - nativeLaunchTimes[index - 1] >= 8000000,
        'Document launches must not bypass the safety gap');

// End-to-end previous-session late reconciliation retires only successful,
// unchanged records. One disposed app cannot strand other pending layouts.
files = [0, 1, 2].map(index => ({index, get_path: () => `/state/late-${index}.json`,
    get_parent: () => ({get_path: () => '/state/apps'}),
    query_info: () => ({get_modification_date_time: () => ({to_unix: () => index})}),
}));
removed.length = 0;
({restorer, state} = make());
const lateApp = {get_state: () => 2, get_windows: () => [{}],
    get_app_info: () => ({should_show: () => true})};
restorer._defaultAppSystem = {lookup_app: () => lateApp};
let rewritten = false;
restorer._loadSessionContents = async file => new TextEncoder().encode(JSON.stringify({
    desktop_file_id: 'late.desktop', windows_count: 3, index: file.index,
    window_title: rewritten && file.index === 1 ? 'New live state' : `Saved ${file.index}`,
}));
restorer._restoreQueuedEntry = async config => {
    rewritten = true;
    restorer._deferredLayouts.push({app: config.index === 2
        ? {get_state() { throw Error('disposed'); }, get_windows: () => []} : lateApp, sessionConfig: config});
    return [false, true, true];
};
restorer._moveSession = {moveWindowsByShellApp: async (_app, configs) => {
    configs[0].moved = true; return true;
}};
restorer._waitBeforeNextRestore = async () => true;
restorer._waitForRestoreEvent = async (_app, delay) => { now += delay * 1000; return safe; };
assert.equal(await restorer.restorePreviousSession(true, false), true);
assert.deepEqual(removed, ['/state/late-0.json']);
assert.match(state.get('restore-progress'), /1 records retained/);

// Cancellation while awaiting a late native result cannot retire records or
// clear the interrupted checkpoint, even if that native result is successful.
({restorer, state} = make());
let releaseLate;
restorer._heldApplications = {};
restorer._deferredLayouts = [{app: lateApp, sessionConfig: {desktop_file_id: 'late.desktop'}}];
restorer._moveSession = {moveWindowsByShellApp: () => new Promise(resolve => { releaseLate = resolve; }), destroy() {}};
restorer._waitForRestoreEvent = async (_app, delay) => { now += delay * 1000; return safe; };
restorer._checkpointApplication('late.desktop');
let cancelledRetirements = 0;
const cancelling = restorer._reconcileDeferredLayouts(async () => cancelledRetirements++);
for (let turn = 0; turn < 10 && !releaseLate; turn++) await Promise.resolve();
assert.equal(typeof releaseLate, 'function', 'Ready entry must reach its native attempt');
restorer.cancel();
releaseLate(true);
await cancelling;
assert.equal(cancelledRetirements, 0);
// The real mover invokes this immediately before native work; a cancelled
// result cannot falsely clear whichever app owns the durable checkpoint.
assert.equal(state.get('restore-active-application'), 'late.desktop');

// Real launch-first pipeline: a STARTING app never holds the next launch for
// its 30-second readiness budget. All native layouts follow the launch phase,
// ready apps finish before the slow app expires, and checkpoints stay owned.
({restorer, state} = make());
const pipelineEvents = [];
const pipelineStates = new Map([['slow.desktop', 0], ['fast.desktop', 0]]);
const pipelineApps = new Map([...pipelineStates].map(([id]) => [id, {
    get_id: () => id, get_name: () => id, get_state: () => pipelineStates.get(id),
    get_windows: () => pipelineStates.get(id) === 2 ? [{}] : [],
    get_app_info: () => ({}),
    launch: () => {
        assert.equal(restorer._launchPhase, true);
        assert.equal(state.get('restore-active-application'), id);
        pipelineEvents.push(['launch', id, now]);
        pipelineStates.set(id, id === 'slow.desktop' ? 1 : 2);
        return true;
    },
}]));
Object.assign(restorer, {_restore_session_interval: 1000,
    _restoredApps: new Map(), _launchedFilesByApp: new Map(), _cmdAppIdMap: new Map(),
    _getProperGpuPref: () => 0,
    _defaultAppSystem: {lookup_app: id => pipelineApps.get(id), get_running: () => []},
    _moveSession: {moveWindowsByShellApp: async (app, configs, checkpoint, isCurrent) => {
        assert.equal(restorer._launchPhase, false);
        assert.equal(isCurrent(), true);
        checkpoint();
        assert.equal(state.get('restore-active-application'), app.get_id());
        pipelineEvents.push(['layout', app.get_id(), now]);
        configs[0].moved = true;
        return true;
    }},
});
restorer._loadSessionContents = async () => new TextEncoder().encode(JSON.stringify({
    x_session_config_objects: [...pipelineStates.keys()].map(desktop_file_id => ({desktop_file_id})),
}));
restorer._waitBeforeNextRestore = async function (minimum = 1000, fixed = false) {
    now += (fixed ? minimum : safety.namespace.remainingRestoreDelay(
        Math.max(minimum, this._restore_session_interval), this._entryStartedAt, now)) * 1000;
    return safe && !this._destroyed;
};
restorer._waitForRestoreEvent = async (_app, delay) => {
    assert.equal(restoreSessionObject.activeRestorer, restorer);
    assert.equal(restoreBusy, 1, 'Restore ownership covers the full two-phase lifecycle');
    now += delay * 1000;
    return safe && !restorer._destroyed;
};
now = 0;
assert.equal(await restorer.restoreSessionFromFile('/two-phase'), true);
assert.deepEqual(pipelineEvents, [
    ['launch', 'slow.desktop', 0], ['launch', 'fast.desktop', 8000000],
    ['layout', 'fast.desktop', 9000000],
]);
assert.equal(now, 30000000);
assert.equal(restorer._retained, 1);
assert.equal(restoreSessionObject.restoringApps.size, 0);
assert.equal(restoreBusy, 0);

// Legacy argv records resolve only a newly launched child. Expired PID maps
// cannot apply late callbacks and no accepted command retires on launch alone.
({restorer, state} = make());
Object.assign(restorer, {_heldApplications: {}, _deferredLayouts: [], _retained: 0,
    _timedOutApps: new Set(),
    _cmdAppIdMap: new Map([['editor', 123]]),
    _defaultAppSystem: {lookup_app: () => null, get_running: () => []},
    _restoreOneSession: async () => [true, false],
    _waitForRestoreEvent: async (_app, delay) => { now += delay * 1000; return true; },
});
const legacyRecord = {cmd: ['editor']};
restoreSessionObject.restoringApps.set(123, {saved_window_sessions: [legacyRecord]});
assert.equal((await restorer._restoreQueuedEntry(legacyRecord, {deferLayout: true}))[2], true);
assert.equal(restorer._deferredLayouts[0].mappingKey, 123);
await restorer._reconcileDeferredLayouts(() => assert.fail('Unmatched command must be retained'));
assert.equal(restorer._retained, 1);
assert.equal(restoreSessionObject.restoringApps.has(123), false);
const childApp = {get_windows: () => [{get_pid: () => 123}]};
restorer._defaultAppSystem.get_running = () => [childApp];
assert.equal(restorer._deferredApplication({sessionConfig: legacyRecord}), childApp);
assert.equal(restorer._deferredApplication({sessionConfig: {cmd: ['other'], pid: 123}}), null);

// A large ready backlog gets an initial native turn for every entry. Other
// windows cannot exhaust a record's layout budget before its first attempt.
({restorer, state} = make());
const backlogApp = {get_state: () => 2, get_windows: () => [{}]};
let backlogHandled = 0;
Object.assign(restorer, {_heldApplications: {}, _retained: 0,
    _deferredLayouts: Array.from({length: 20}, () => ({app: backlogApp,
        sessionConfig: {desktop_file_id: 'backlog.desktop'}})),
    _moveSession: {moveWindowsByShellApp: async (_app, configs) => {
        now += 2000000; configs[0].moved = true; return true;
    }},
    _waitForRestoreEvent: async (_app, delay) => { now += delay * 1000; return true; },
});
now = 0;
await restorer._reconcileDeferredLayouts(async () => backlogHandled++);
assert.equal(backlogHandled, 20);
assert.equal(restorer._retained, 0);
assert.equal(now, 41000000);

// Exercise the real indicator callback gates, including an already queued
// callback and revalidation at the native boundary, without a desktop session.
const indicatorSource = new vm.SourceTextModule(await readFile(new URL('indicator.js', base), 'utf8'), {context});
await indicatorSource.link(name => {
    if (name === './restoreSession.js') return source;
    if (name === './restoreSafety.js') return safety;
    const exports = name === './recallActivity.js' ? {...stubs[name], recallActivity: {}}
        : name === 'gi://GObject' ? {default: {registerClass: cls => cls}}
        : name === 'resource:///org/gnome/shell/ui/panelMenu.js' ? {Button: class {}}
        : stubs[name] ?? (name.startsWith('gi://') ? {default: {}} : {});
    return new vm.SyntheticModule(Object.keys(exports), function () {
        for (const [key, value] of Object.entries(exports)) this.setExport(key, value);
    }, {context});
});
await indicatorSource.evaluate();
const indicator = Object.assign(Object.create(indicatorSource.namespace.AwsIndicator.prototype), {
    _closingWindows: new Set(), _restoredWindows: new Set(), _restoringWindows: new Map(),
    _moveSession: {}, _windowRestoreQueue: Promise.resolve(), _lastWindowRestoreAt: 0,
    _waitForWindowRestoreTurn: async () => true,
});
restoreSessionObject.activeRestorer = restorer;
restorer._launchPhase = true;
assert.equal(await indicator._restoreWindowOnce({}, []), false,
    'Launch-phase first-frame/shown/title callbacks must not start a settle/layout operation');
const callbackWindow = {get_pid: () => 123};
const callbackSessions = [{}];
restoreSessionObject.restoringApps.set(childApp, {saved_window_sessions: callbackSessions});
indicator._windowTracker = {get_window_app: () => childApp};
assert.equal(await indicator._enqueueWindowRestore(callbackWindow, callbackSessions, {
    moveWindowByMetaWindow: () => assert.fail('Queued callback bypassed launch phase'),
}), false);
restorer._launchPhase = false;
assert.equal(await indicator._enqueueWindowRestore(callbackWindow, callbackSessions, {
    moveWindowByMetaWindow: async (_window, _sessions, isCurrent) => {
        assert.equal(isCurrent(), true);
        restorer._launchPhase = true;
        assert.equal(isCurrent(), false, 'A stale callback must recheck the phase inside native work');
        return false;
    },
}), false);
restoreSessionObject.activeRestorer = null;
restoreSessionObject.restoringApps.clear();
console.log('Restore queue regressions passed');

// LibreOffice ownership: process argv is not a list of currently open windows.
stubs['gi://GLib'].default.BookmarkFile = class { load_from_file() {} get_uris() { return []; } };
stubs['gi://GLib'].default.get_user_data_dir = () => '/synthetic';
const originalFileFactory = stubs['gi://Gio'].default.File.new_for_path;
stubs['gi://Gio'].default.File.new_for_path = path => ({...originalFileFactory(path),
    enumerate_children: () => {
        let sent = false;
        return {next_file: () => sent ? null : (sent = true, {
            get_symlink_target: () => '/synthetic/current.odt',
        }), close() {}};
    },
});
const officeFiles = openFiles.namespace;
const officeResolver = new officeFiles.OpenFileResolver();
const saveSource = new vm.SourceTextModule(await readFile(new URL('saveSession.js', base), 'utf8'), {context});
const commandPrivacy = new vm.SourceTextModule(await readFile(new URL('commandPrivacy.js', base), 'utf8'), {context});
await commandPrivacy.link(() => { throw Error('Unexpected command privacy dependency'); });
await saveSource.link(name => {
    if (name === './openFiles.js') return openFiles;
    if (name === './commandPrivacy.js') return commandPrivacy;
    const exports = name === './runtimeSafety.js' ? {runtimeSafety: {}}
        : name === './constants.js' ? {shellVersion: 50}
        : stubs[name] ?? (name.startsWith('gi://') ? {default: {}} : {});
    return new vm.SyntheticModule(Object.keys(exports), function () {
        for (const [key, value] of Object.entries(exports)) this.setExport(key, value);
    }, {context});
});
await saveSource.evaluate();
const saveDetails = {pid: 123, desktop_file_id: 'org.libreoffice.LibreOffice.desktop',
    wm_class: 'libreoffice-writer', window_title: 'current.odt — LibreOffice Writer'};
const fakeSaver = Object.assign(Object.create(saveSource.namespace.SaveSession.prototype), {
    _openFileResolver: officeResolver,
});
fakeSaver._setFieldsFromProcess(['date', 'time', 'zone', 'year', 'day', 'cpu', 'mem', 'pid',
    'flatpak', '/synthetic/closed-old.odt'], saveDetails);
assert.deepEqual(Array.from(saveDetails.open_files), ['/synthetic/current.odt'],
    'The real saver must pass LibreOffice identity even through a wrapper executable');
fakeSaver._setFieldsFromProcess(['date', 'time', 'zone', 'year', 'day', 'cpu', 'mem', 'pid',
    'flatpak', '/synthetic/current.odt', '--token=private-value'], saveDetails);
assert.equal(saveDetails.command_requires_input, true);
assert.ok(!JSON.stringify(saveDetails).includes('private-value'), 'Actual persisted saver fields contain no token');
assert.deepEqual(Array.from(saveDetails.open_files), ['/synthetic/current.odt'], 'Redaction must not affect LibreOffice document ownership');
assert.deepEqual(Array.from(officeResolver.resolve(123,
    ['/usr/bin/soffice.bin', '/synthetic/closed-old.odt'],
    'current.odt — LibreOffice Writer')), ['/synthetic/current.odt']);
assert.deepEqual(Array.from(officeFiles.sessionDocumentFiles({desktop_file_id: 'libreoffice-writer.desktop',
    window_title: 'current.odt — LibreOffice Writer',
    open_files: ['/synthetic/current.odt', '/synthetic/closed-old.odt']})), ['/synthetic/current.odt']);
assert.equal(officeFiles.documentFilesForWindow(['/synthetic/a/report.odt', '/synthetic/b/report.odt'],
    'report.odt — LibreOffice Writer').length, 0, 'Ambiguous paths must not be guessed');
assert.equal(officeFiles.documentFilesForWindow(['/synthetic/report.odt'],
    'report.odt.bak — LibreOffice Writer').length, 0);
assert.deepEqual(Array.from(officeFiles.documentFilesForWindow(['/synthetic/report.odt'],
    '*report — LibreOffice Writer')), ['/synthetic/report.odt']);

restoreSessionObject.documentRequests.clear();
let officeRequests = [];
let blankOfficeRequests = 0;
let officeState = 2;
let observedWindows = [];
let accepted = true;
const officeApp = id => ({get_id: () => id, get_name: () => 'LibreOffice', get_state: () => officeState,
    get_windows: () => observedWindows, get_app_info: () => ({get_id: () => id,
        supports_files: () => true, supports_uris: () => false,
        get_supported_types: () => ['application/vnd.oasis.opendocument.text'],
        launch: paths => { officeRequests.push(...paths.map(file => file.path)); return accepted; },
    }), launch: () => { blankOfficeRequests++; return true; },
});
const writer = officeApp('libreoffice-writer.desktop');
const calc = officeApp('libreoffice-calc.desktop');
const officeLauncher = () => Object.assign(make().restorer, {
    _recordLedger: {}, _launchedFilesByApp: new Map(), _restoredApps: new Map(),
    _defaultAppSystem: {get_running: () => [writer, calc]}, _getProperGpuPref: () => 0,
});
let office = officeLauncher();
office.launch(writer, 0, ['/synthetic/current.odt']);
officeLauncher().launch(writer, 0, ['/synthetic/current.odt']);
officeLauncher().launch(calc, 0, ['/synthetic/current.odt']);
assert.equal(officeRequests.length, 1, 'Cross-queue and suite launchers share document identities');
now += 31 * 1000000;
officeState = 1;
officeLauncher().launch(calc, 0, ['/synthetic/current.odt']);
assert.equal(officeRequests.length, 1, 'STARTING suite transactions cannot expire into duplicate launches');
assert.equal(blankOfficeRequests, 0, 'Deduplicated suite requests must not open a blank window');
officeState = 2;
observedWindows = [{get_pid: () => 123, get_title: () => 'current.odt — LibreOffice Writer'}];
officeLauncher().launch(writer, 0, ['/synthetic/current.odt']);
assert.equal(officeRequests.length, 1, 'Confirmed live documents remain skipped after pending request expiry');
observedWindows = [];
officeState = 0;
officeLauncher().launch(writer, 0, ['/synthetic/current.odt']);
assert.equal(officeRequests.length, 2, 'Stopped applications cannot keep stale request holds');
restoreSessionObject.documentRequests.clear();
officeState = 2;
accepted = false;
office = officeLauncher();
office.launch(writer, 0, ['/synthetic/current.odt'], {_recovery_key: 'a'.repeat(64)});
assert.equal(office._recordLedger['a'.repeat(64)], undefined, 'Rejected opens must roll back the disposition');
accepted = true;
office.launch(writer, 0, ['/synthetic/current.odt'], {_recovery_key: 'b'.repeat(64)});
assert.equal(office._recordLedger['b'.repeat(64)], 'document-requested');
restoreSessionObject.documentRequests.clear();

// Consecutive logins cannot promote a discarded old record; manual recovery
// still includes it and does not consume the preserved historical bytes.
const officeRecord = (title, id, generation) => ({desktop_file_id: 'libreoffice-writer.desktop',
    windows_count: 1, window_title: title, window_id: id, pid: id, process_create_time: generation,
    recovery_generation: generation, open_files: ['/synthetic/' + title]});
files = [
    {config: officeRecord('new.odt', 2, 'new-login'), modified: 200, path: '/state/new.json'},
    {config: officeRecord('old.odt', 1, 'old-login'), modified: 100, path: '/state/old.json'},
].map(item => ({...item, get_path: () => item.path,
    get_parent: () => ({get_path: () => '/state/libreoffice-writer'}),
    query_info: () => ({get_modification_date_time: () => ({to_unix: () => item.modified})}),
}));
removed.length = 0;
const handledOffice = [];
const officeRecovery = values => {
    const instance = make(values);
    Object.assign(instance.restorer, {
        _defaultAppSystem: {lookup_app: () => ({get_app_info: () => ({should_show: () => true})})},
        _loadSessionContents: async file => new TextEncoder().encode(JSON.stringify(file.config)),
        _restoreQueuedEntry: async record => { handledOffice.push(record.window_title); return [true, false]; },
        _waitBeforeNextRestore: async () => true,
    });
    return instance;
};
let recovery = officeRecovery();
await recovery.restorer.restorePreviousSession(true, true);
assert.deepEqual(handledOffice, ['new.odt']);
const ledger = recovery.state.get('restore-record-ledger');
assert.ok(Object.values(JSON.parse(ledger)).includes('manual-only'));
assert.equal(recoveryArchives.size, 1, 'Superseded bytes are archived before the active record is consumed');
files = files.filter(file => !removed.includes(file.path));
recovery = officeRecovery({'restore-record-ledger': ledger});
await recovery.restorer.restorePreviousSession(true, true);
assert.deepEqual(handledOffice, ['new.odt'], 'Old record cannot resurface on next login');
await recovery.restorer.restorePreviousSession(true, false);
assert.deepEqual(handledOffice, ['new.odt', 'old.odt'], 'Preserved record remains manually restorable');
assert.ok(!removed.includes('/state/old.json'), 'Manual recovery must not consume old records');
const generations = safety.namespace.automaticRestoreGroups([
    {modified: 2, sessionConfig: {...officeRecord('a.odt', 1, 'current'), windows_count: 10}},
    {modified: 1, sessionConfig: officeRecord('b.odt', 2, 'previous')},
], true);
assert.equal(generations.groups[0].entries.length, 1);
assert.equal(generations.discarded.length, 1);
const manualMany = officeRecovery();
manualMany.restorer._heldApplications = {};
assert.equal(manualMany.restorer._automaticRestorePlan([
    {sessionConfig: officeRecord('one.odt', 1, 'old')},
    {sessionConfig: officeRecord('two.odt', 2, 'old')},
], false).groups[0].entries.length, 2, 'Manual recovery cannot truncate historical documents to windows_count');

// A document request survives layout failure without being automatically
// relaunched after the queue checkpoint was cleared.
handledOffice.length = 0;
recovery = officeRecovery();
recovery.restorer._restoreQueuedEntry = async record => {
    handledOffice.push(record.window_title);
    recovery.restorer._setRecordDisposition(record, 'document-requested');
    return [false, false];
};
await recovery.restorer.restorePreviousSession(true, true);
assert.deepEqual(handledOffice, ['old.odt']);
assert.equal(recovery.state.get('last-automatic-restore-attempt'), 0);
const pendingLedger = recovery.state.get('restore-record-ledger');
recovery = officeRecovery({'restore-record-ledger': pendingLedger});
await recovery.restorer.restorePreviousSession(true, true);
assert.deepEqual(handledOffice, ['old.odt']);
await recovery.restorer.restorePreviousSession(true, false);
assert.deepEqual(handledOffice, ['old.odt', 'old.odt'], 'Layout-only retained records remain manually recoverable');

const badLedger = officeRecovery({'restore-record-ledger': 'broken'});
assert.equal(await badLedger.restorer.restorePreviousSession(true, true), false);
assert.equal(await badLedger.restorer.restorePreviousSession(true, false), true,
    'Malformed replay metadata cannot block explicit manual recovery');
assert.equal(badLedger.state.get('restore-record-ledger'), 'broken', 'Manual fallback must not erase the bad metadata');
stubs['gi://Gio'].default.File.new_for_path = originalFileFactory;
console.log('LibreOffice ownership, suite deduplication, rejected opens and persistent manual recovery passed');
