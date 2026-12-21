// Actions the notebook page may ask of its window (spec 021): the drawn buttons close it, collapse it into the
// bubble, or toggle the tall window; `state` reads the window placement. `minimize` stays refused: it would
// bring back the macOS Dock animation.
const ACTIONS = Object.freeze(['close', 'collapse', 'maximize', 'state']);

function windowAction(action, handlers) {
  if (typeof action !== 'string' || !ACTIONS.includes(action)) throw new Error('Ação de janela inválida.');
  return handlers[action]();
}

module.exports = { windowAction, ACTIONS };
