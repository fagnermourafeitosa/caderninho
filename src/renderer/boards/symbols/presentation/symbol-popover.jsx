// The symbol popover beside the rail: a search field and the catalog grid by category. Choosing arms the tool.
import { useEffect, useMemo, useRef, useState } from 'react';
import { CATEGORIES, SYMBOLS } from '../domain/catalog.js';
import { searchSymbols } from '../domain/symbol-search.js';
import { symbolPreview } from '../infrastructure/symbol-pictures.js';
import { useDismiss } from '../../canvas/use-dismiss.js';

const PREVIEWS = new Map(SYMBOLS.map(symbol => [symbol.id, symbolPreview(symbol)]));

export function SymbolPopover({ top, opened, onChoose, onClose, keepOpen }) {
  const root = useRef(null), input = useRef(null);
  const [query, setQuery] = useState('');
  const groups = useMemo(() => searchSymbols(query, { CATEGORIES, SYMBOLS }), [query]);
  // Every opening (the rail, or M while already open) puts the caret back in the search.
  useEffect(() => { input.current?.focus({ preventScroll: true }); }, [opened]);
  useDismiss(root, onClose, keepOpen);
  const first = groups[0]?.symbols[0];
  return (
    <div ref={root} className="board-popover board-symbols" role="dialog" aria-label="Símbolos" style={{ top }}>
      <input ref={input} type="search" placeholder="Buscar símbolo" aria-label="Buscar símbolo" value={query} onChange={event => setQuery(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && first) onChoose(first); }} />
      <div className="board-symbols-list">
        {groups.length ? groups.map(({ category, symbols }) => (
          <section key={category.id}>
            <h3>{category.label}</h3>
            <div className="board-symbols-grid">
              {symbols.map(symbol => (
                <button key={symbol.id} type="button" data-symbol={symbol.id} title={symbol.label} aria-label={symbol.label} onClick={() => onChoose(symbol)}>
                  <img src={PREVIEWS.get(symbol.id)} alt="" draggable="false" /><span>{symbol.label}</span>
                </button>
              ))}
            </div>
          </section>
        )) : <p className="board-symbols-empty">Nenhum símbolo encontrado</p>}
      </div>
    </div>
  );
}
