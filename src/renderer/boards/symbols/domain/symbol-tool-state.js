// The symbol tool's state machine (spec 018): Idle -> Picking -> Armed -> Idle.
// `opened` counts openings, so opening again while the picker is shown moves focus back to its search.
const SYMBOL_TOOL = 'symbols';
const IDLE = Object.freeze({ mode: 'idle', symbol: null, opened: 0 });

function symbolToolStep(state, event) {
  switch (event.type) {
    case 'open': return { mode: 'picking', symbol: null, opened: state.opened + 1 };
    case 'close': return state.mode === 'picking' ? { ...IDLE, opened: state.opened } : state;
    case 'toggle': return symbolToolStep(state, { type: state.mode === 'picking' ? 'close' : 'open' });
    case 'choose': return { mode: 'armed', symbol: event.symbol, opened: state.opened };
    case 'press': return state.mode === 'armed' ? IDLE : state;
    case 'tool': return state.mode === 'armed' && event.tool !== SYMBOL_TOOL ? IDLE : state;
    default: throw new Error(`Evento desconhecido da ferramenta de símbolos: ${event.type}`);
  }
}

module.exports = { symbolToolStep, IDLE, SYMBOL_TOOL };
