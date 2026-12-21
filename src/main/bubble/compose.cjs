// The window shell of spec 020: it collapses the notebook into the floating bubble and expands it back.
// Every effect goes through a port (notebook window, bubble window, settings, screen, timers), so the flow is
// testable without Electron. The notebook renderer plays the animations and reports each step's end; a
// fallback timer finishes a step whose reply never arrives, so a stuck renderer never strands the user.
const { bubbleStep } = require('./domain/bubble-state.cjs');
const { BUBBLE_SIZE, defaultBubblePosition, clampBubble, parseBubblePosition, isClick } = require('./domain/bubble-position.cjs');
const { movePosition } = require('../window-move.cjs');

const POSITION_KEY = 'bubble_position', CHANNEL = 'notebook:bubble', FALLBACK_MS = 800;

function createBubbleShell({ notebook, bubble, settings, screen, timers = globalThis }) {
  let state = 'open', fallback = null, press = null, played = false, queued = null;
  const step = event => { state = bubbleStep(state, event); };
  const wait = reply => { timers.clearTimeout(fallback); fallback = timers.setTimeout(() => animated(reply), FALLBACK_MS); };
  const stopWaiting = () => { timers.clearTimeout(fallback); fallback = null; };
  const placement = () => {
    const saved = parseBubblePosition(settings.get(POSITION_KEY));
    return clampBubble(saved || defaultBubblePosition(screen.workAreaOf(notebook().getBounds())), screen.workAreas());
  };
  // The animation grows from, and shrinks into, the bubble's centre, in the notebook window's coordinates.
  const origin = position => {
    const bounds = notebook().getBounds();
    return { x: position.x + BUBBLE_SIZE / 2 - bounds.x, y: position.y + BUBBLE_SIZE / 2 - bounds.y };
  };
  const send = (phase, position, extra = {}) => notebook().send(CHANNEL, { phase, origin: origin(position), ...extra });

  function collapse() {
    if (state !== 'open') return;
    step('collapse');
    send('collapse', placement());
    wait('collapsed');
  }
  // The yellow button: macOS already played its Dock animation. The window comes back from the Dock invisible
  // and hidden, so the Dock keeps no minimized tile, and the bubble takes its place.
  function minimized() {
    if (state !== 'open') return;
    step('minimized');
    const win = notebook(), position = placement();
    win.setOpacity(0); win.restore(); win.hide(); win.setOpacity(1);
    send('collapse', position);
    bubble.show(position);
  }
  // `daily`: land on the day page with the cursor in the daily note (a bubble or Dock click); a reminder
  // notification opens its own note instead.
  // A request during the collapse (a reminder, a Dock click) waits for it to end, so the notebook never flashes.
  function expand({ daily = true } = {}) {
    if (state === 'collapsing') { queued = { daily }; return; }
    if (state !== 'bubble') return;
    step('expand');
    played = false;
    const position = bubble.position() || placement();
    bubble.hide();
    send('expand-prepare', position, { daily });
    wait('prepared');
  }
  function animated(reply) {
    if (reply === 'collapsed' && state === 'collapsing') {
      stopWaiting(); step('collapsed');
      notebook().hide(); bubble.show(placement());
      if (queued) { const request = queued; queued = null; expand(request); }
    } else if (reply === 'prepared' && state === 'expanding' && !played) {
      played = true;
      const win = notebook();
      win.show(); win.focus();
      win.send(CHANNEL, { phase: 'expand-play' });
      wait('expanded');
    } else if (reply === 'expanded' && state === 'expanding') {
      stopWaiting(); step('expanded');
    }
  }
  // A press that barely moves is a click and expands; a longer one drags the bubble and saves where it lands.
  function pointer(phase) {
    if (state !== 'bubble') { press = null; return; }
    const cursor = screen.cursor();
    if (phase === 'start') { press = { origin: cursor, at: bubble.position(), moved: false }; return; }
    if (!press) return;
    if (!isClick(press.origin, cursor)) press.moved = true;
    if (phase === 'move') {
      const next = press.moved && movePosition(press.at, press.origin, cursor);
      if (next) bubble.setPosition(next);
      return;
    }
    const { moved } = press; press = null;
    if (!moved) { expand(); return; }
    const landed = clampBubble(bubble.position(), screen.workAreas());
    bubble.setPosition(landed);
    settings.set(POSITION_KEY, JSON.stringify(landed));
  }
  function close() { stopWaiting(); press = null; queued = null; state = 'open'; bubble.close(); }

  return { collapse, minimized, expand, animated, pointer, close, state: () => state };
}

module.exports = { createBubbleShell, POSITION_KEY, CHANNEL };
