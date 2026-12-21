const test = require('node:test');
const assert = require('node:assert/strict');
const { bubbleStep } = require('../src/main/bubble/domain/bubble-state.cjs');
const { BUBBLE_SIZE, defaultBubblePosition, clampBubble, parseBubblePosition, isClick } = require('../src/main/bubble/domain/bubble-position.cjs');
const { registerBubble } = require('../src/main/bubble/presentation/ipc.cjs');
const { createBubbleShell } = require('../src/main/bubble/compose.cjs');

test('bubble state follows collapse, the yellow button and expand, ignoring repeats', () => {
  assert.equal(bubbleStep('open', 'collapse'), 'collapsing');
  assert.equal(bubbleStep('collapsing', 'collapse'), 'collapsing');
  assert.equal(bubbleStep('collapsing', 'collapsed'), 'bubble');
  assert.equal(bubbleStep('open', 'minimized'), 'bubble');
  assert.equal(bubbleStep('bubble', 'expand'), 'expanding');
  assert.equal(bubbleStep('expanding', 'expand'), 'expanding');
  assert.equal(bubbleStep('expanding', 'expanded'), 'open');
  assert.equal(bubbleStep('open', 'expand'), 'open');
  assert.equal(bubbleStep('bubble', 'collapse'), 'bubble');
  assert.throws(() => bubbleStep('open', 'fly'));
});

test('the bubble starts at the bottom-right corner of the work area', () => {
  assert.deepEqual(defaultBubblePosition({ x: 0, y: 25, width: 1440, height: 875 }), { x: 1440 - 24 - BUBBLE_SIZE, y: 25 + 875 - 24 - BUBBLE_SIZE });
});

test('a bubble position is kept on screen, moving to the nearest display when off every one', () => {
  const areas = [{ x: 0, y: 0, width: 1000, height: 800 }, { x: 1000, y: 0, width: 800, height: 600 }];
  assert.deepEqual(clampBubble({ x: 100, y: 100 }, areas), { x: 100, y: 100 });
  assert.deepEqual(clampBubble({ x: 1500, y: 300 }, areas), { x: 1500, y: 300 });
  assert.deepEqual(clampBubble({ x: 990, y: 790 }, areas), { x: 1000 - BUBBLE_SIZE, y: 800 - BUBBLE_SIZE });
  assert.deepEqual(clampBubble({ x: 5000, y: 100 }, areas), { x: 1800 - BUBBLE_SIZE, y: 100 });
  assert.deepEqual(clampBubble({ x: -300, y: -300 }, areas), { x: 0, y: 0 });
});

test('a stored bubble position is read only when it is two integers', () => {
  assert.deepEqual(parseBubblePosition('{"x":10,"y":-20}'), { x: 10, y: -20 });
  for (const raw of [null, '', 'oops', '{"x":1.5,"y":2}', '{"x":"1","y":2}', '[1,2]', '{"x":1e12,"y":0}']) assert.equal(parseBubblePosition(raw), null, String(raw));
});

test('a press that moves less than 4 points is a click', () => {
  assert.equal(isClick({ x: 10, y: 10 }, { x: 13, y: 12 }), true);
  assert.equal(isClick({ x: 10, y: 10 }, { x: 14, y: 10 }), false);
});

function fakeIpc() {
  const listeners = {};
  return { on: (channel, listener) => { listeners[channel] = listener; }, emit: (channel, sender, ...args) => listeners[channel]({ sender }, ...args), listeners };
}

test('bubble IPC accepts pointer phases only from the bubble and animation replies only from the notebook', () => {
  const ipc = fakeIpc(), bubble = {}, notebook = {}, calls = [];
  registerBubble(ipc, { bubbleContents: () => bubble, notebookContents: () => notebook, shell: { pointer: phase => calls.push(['pointer', phase]), animated: kind => calls.push(['animated', kind]) } });
  ipc.emit('bubble:pointer', bubble, 'start');
  ipc.emit('bubble:pointer', bubble, 'fly');
  ipc.emit('bubble:pointer', notebook, 'end');
  ipc.emit('notebook:bubble-animated', notebook, 'collapsed');
  ipc.emit('notebook:bubble-animated', notebook, { kind: 'expanded' });
  ipc.emit('notebook:bubble-animated', bubble, 'expanded');
  assert.deepEqual(calls, [['pointer', 'start'], ['animated', 'collapsed']]);
});

// A notebook window, a bubble window, a settings map and manual timers.
function harness({ saved = null } = {}) {
  const log = [], settings = new Map(saved ? [['bubble_position', saved]] : []);
  const timers = [];
  let cursor = { x: 0, y: 0 }, bubbleAt = null;
  const notebook = {
    bounds: { x: 100, y: 100, width: 820, height: 820 },
    hide: () => log.push('notebook:hide'), show: () => log.push('notebook:show'), focus: () => log.push('notebook:focus'),
    restore: () => log.push('notebook:restore'), setOpacity: value => log.push('notebook:opacity ' + value),
    getBounds() { return this.bounds; }, send: (channel, payload) => log.push(['send', channel, payload]),
  };
  const bubble = {
    show: position => { bubbleAt = position; log.push(['bubble:show', position]); }, hide: () => { bubbleAt = null; log.push('bubble:hide'); },
    setPosition: position => { bubbleAt = position; }, position: () => bubbleAt, close: () => log.push('bubble:close'),
  };
  const shell = createBubbleShell({
    notebook: () => notebook, bubble,
    settings: { get: key => settings.get(key) ?? null, set: (key, value) => settings.set(key, value) },
    screen: { workAreas: () => [{ x: 0, y: 0, width: 1440, height: 900 }], workAreaOf: () => ({ x: 0, y: 0, width: 1440, height: 900 }), cursor: () => cursor },
    timers: { setTimeout: (callback, ms) => { const timer = { callback, ms }; timers.push(timer); return timer; }, clearTimeout: timer => { if (timer) timer.cleared = true; } },
  });
  return { shell, log, settings, timers, moveCursor: point => { cursor = point; }, bubbleAt: () => bubbleAt };
}
const sends = log => log.filter(entry => Array.isArray(entry) && entry[0] === 'send').map(entry => entry[2].phase);

test('collapse animates the notebook, then hides it and shows the bubble at the default corner', () => {
  const { shell, log } = harness();
  shell.collapse();
  shell.collapse();
  assert.equal(shell.state(), 'collapsing');
  assert.deepEqual(sends(log), ['collapse']);
  shell.animated('collapsed');
  assert.equal(shell.state(), 'bubble');
  assert.deepEqual(log.slice(-2), ['notebook:hide', ['bubble:show', { x: 1440 - 24 - BUBBLE_SIZE, y: 900 - 24 - BUBBLE_SIZE }]]);
});

test('a stuck notebook animation still collapses after the timeout', () => {
  const { shell, timers } = harness();
  shell.collapse();
  timers.at(-1).callback();
  assert.equal(shell.state(), 'bubble');
});

test('the yellow button ends in the bubble: the window comes back from the Dock hidden', () => {
  const { shell, log } = harness();
  shell.minimized();
  assert.equal(shell.state(), 'bubble');
  assert.deepEqual(log.slice(0, 4), ['notebook:opacity 0', 'notebook:restore', 'notebook:hide', 'notebook:opacity 1']);
  assert.equal(log.at(-1)[0], 'bubble:show');
});

test('expand prepares the notebook, shows it, plays the animation and lands on the daily note', () => {
  const { shell, log } = harness();
  shell.minimized();
  shell.expand();
  assert.equal(shell.state(), 'expanding');
  assert.ok(log.includes('bubble:hide'));
  assert.deepEqual(sends(log), ['collapse', 'expand-prepare']);
  shell.animated('prepared');
  assert.deepEqual(log.slice(-3, -1), ['notebook:show', 'notebook:focus']);
  assert.deepEqual(log.at(-1).slice(0, 2), ['send', 'notebook:bubble']);
  assert.equal(log.at(-1)[2].phase, 'expand-play');
  shell.animated('expanded');
  assert.equal(shell.state(), 'open');
  shell.expand();
  assert.equal(shell.state(), 'open');
});

test('the animation origin is the bubble centre relative to the notebook window', () => {
  const { shell, log } = harness({ saved: '{"x":500,"y":400}' });
  shell.collapse();
  assert.deepEqual(log.find(entry => Array.isArray(entry))[2], { phase: 'collapse', origin: { x: 500 + BUBBLE_SIZE / 2 - 100, y: 400 + BUBBLE_SIZE / 2 - 100 } });
});

test('a press on the bubble that barely moves expands; a drag moves and saves the bubble', () => {
  const click = harness();
  click.shell.minimized();
  click.moveCursor({ x: 1380, y: 840 }); click.shell.pointer('start');
  click.moveCursor({ x: 1382, y: 841 }); click.shell.pointer('move'); click.shell.pointer('end');
  assert.equal(click.shell.state(), 'expanding');

  const drag = harness();
  drag.shell.minimized();
  const start = drag.bubbleAt();
  drag.moveCursor({ x: 1380, y: 840 }); drag.shell.pointer('start');
  drag.moveCursor({ x: 1080, y: 540 }); drag.shell.pointer('move');
  assert.deepEqual(drag.bubbleAt(), { x: start.x - 300, y: start.y - 300 });
  drag.shell.pointer('end');
  assert.equal(drag.shell.state(), 'bubble');
  assert.deepEqual(JSON.parse(drag.settings.get('bubble_position')), { x: start.x - 300, y: start.y - 300 });
});

test('a pointer outside the bubble state does nothing, and closing the notebook closes the bubble', () => {
  const { shell, log } = harness();
  shell.pointer('start'); shell.pointer('end');
  assert.equal(shell.state(), 'open');
  shell.close();
  assert.equal(log.at(-1), 'bubble:close');
});

test('a bubble click lands on the daily note; a reminder notification keeps its own note', () => {
  const prepare = log => log.find(entry => Array.isArray(entry) && entry[0] === 'send' && entry[2].phase === 'expand-prepare')[2];
  const click = harness();
  click.shell.minimized(); click.shell.expand();
  assert.equal(prepare(click.log).daily, true);
  const reminder = harness();
  reminder.shell.minimized(); reminder.shell.expand({ daily: false });
  assert.equal(prepare(reminder.log).daily, false);
});

test('a request to open during the collapse waits for it to end, then expands without flashing the notebook', () => {
  const { shell, log } = harness();
  shell.collapse();
  shell.expand({ daily: false });
  assert.equal(shell.state(), 'collapsing');
  assert.ok(!log.includes('notebook:show'));
  shell.animated('collapsed');
  assert.equal(shell.state(), 'expanding');
  assert.equal(log.filter(entry => Array.isArray(entry) && entry[0] === 'send').at(-1)[2].daily, false);
});

test('a bubble hidden while its page loads stays hidden when the load ends', async () => {
  const { electronBubbleWindow } = require('../src/main/bubble/infrastructure/electron-bubble-window.cjs');
  let finishLoad, shown = 0;
  class FakeWindow {
    constructor() { this.bounds = {}; this.webContents = { setWindowOpenHandler() {}, on() {}, session: { setPermissionRequestHandler() {} } }; }
    setAlwaysOnTop() {} setVisibleOnAllWorkspaces() {} on() {} isDestroyed() { return false; }
    loadFile() { return new Promise(resolve => { finishLoad = resolve; }); }
    setBounds(bounds) { this.bounds = bounds; } showInactive() { shown += 1; } hide() {}
  }
  const bubble = electronBubbleWindow(FakeWindow);
  const showing = bubble.show({ x: 10, y: 20 });
  bubble.hide();
  finishLoad();
  await showing;
  assert.equal(shown, 0);
  await bubble.show({ x: 10, y: 20 });
  assert.equal(shown, 1);
});
