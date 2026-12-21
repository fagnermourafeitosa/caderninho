// Window shell states (spec 020): the notebook is open, collapsing into the bubble, shown as the bubble,
// or expanding back. A request that does not fit the current state is ignored, so repeated clicks are safe.
const STEPS = Object.freeze({
  collapse: { open: 'collapsing' },
  collapsed: { collapsing: 'bubble' },
  // The yellow button: macOS has already minimized the window into the Dock.
  minimized: { open: 'bubble' },
  expand: { bubble: 'expanding' },
  expanded: { expanding: 'open' },
});

function bubbleStep(state, event) {
  const step = STEPS[event];
  if (!step) throw new Error('Evento da bolinha inválido: ' + event);
  return step[state] || state;
}

module.exports = { bubbleStep };
