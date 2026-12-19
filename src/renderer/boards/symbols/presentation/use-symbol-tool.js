// Binds the symbol tool's state machine (domain/symbol-tool-state.js) to Excalidraw: the custom tool, the canvas
// press that drops the armed symbol, and the M shortcut.
import { useCallback, useEffect, useRef, useState } from 'react';
import { symbolToolStep, IDLE, SYMBOL_TOOL } from '../domain/symbol-tool-state.js';
import { insertSymbol } from '../infrastructure/insert-symbol.js';

export { SYMBOL_TOOL };
const plainKey = (event, letter) => event.key.toLowerCase() === letter && !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey;
const railSelector = `.board-rail [data-tool="${SYMBOL_TOOL}"]`;

export function useSymbolTool({ api, host, focusCanvas, onError }) {
  const state = useRef(IDLE);
  const [view, setView] = useState({ tool: IDLE, top: 0 });
  // The pointer handler reads the ref, so a press always sees the latest state.
  const dispatch = useCallback(event => {
    const next = symbolToolStep(state.current, event);
    if (next === state.current) return next;
    state.current = next;
    const button = next.mode === 'picking' ? host.current?.querySelector(railSelector) : null;
    setView(previous => ({ tool: next, top: button ? (button.closest('.board-rail')?.offsetTop ?? 0) + button.offsetTop : previous.top }));
    return next;
  }, [host]);

  const choose = useCallback(symbol => {
    dispatch({ type: 'choose', symbol });
    api?.setActiveTool({ type: 'custom', customType: SYMBOL_TOOL });
    focusCanvas();
  }, [api, dispatch, focusCanvas]);
  // The rail button toggles the popover itself, so a press on it is not an outside press.
  const keepOpen = useCallback(target => Boolean(target.closest?.(railSelector)), []);
  const closePicker = useCallback(() => dispatch({ type: 'close' }), [dispatch]);
  const togglePicker = useCallback(() => dispatch({ type: 'toggle' }), [dispatch]);
  const toolChanged = useCallback(tool => dispatch({ type: 'tool', tool }), [dispatch]);

  const report = useRef(onError);
  report.current = onError;
  useEffect(() => {
    if (!api) return undefined;
    const offPointer = api.onPointerDown((tool, pointer) => {
      const { mode, symbol } = state.current;
      if (tool.type !== 'custom' || tool.customType !== SYMBOL_TOOL || mode !== 'armed') return;
      dispatch({ type: 'press' });
      api.setActiveTool({ type: 'selection' });
      insertSymbol(api, symbol, pointer.origin).catch(error => report.current(`Não foi possível inserir o símbolo: ${error.message}`));
    });
    api.registerAction({ name: 'caderninhoSymbols', label: 'Símbolos', trackEvent: false, keyTest: event => plainKey(event, 'm'), perform: () => { dispatch({ type: 'open' }); return false; } });
    return offPointer;
  }, [api, dispatch]);

  const picker = view.tool.mode === 'picking' ? { top: view.top, opened: view.tool.opened } : null;
  return { picker, togglePicker, closePicker, keepOpen, choose, toolChanged };
}
