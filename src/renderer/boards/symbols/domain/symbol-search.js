// Symbol search: case- and accent-insensitive match on label, id and keywords, grouped by category in catalog order.
const fold = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const haystack = symbol => fold([symbol.label, symbol.id, ...(symbol.keywords || [])].join(' '));

function searchSymbols(query, { CATEGORIES, SYMBOLS }) {
  const needle = fold(query || '');
  const matches = needle ? SYMBOLS.filter(symbol => haystack(symbol).includes(needle)) : SYMBOLS;
  return CATEGORIES
    .map(category => ({ category, symbols: matches.filter(symbol => symbol.category === category.id) }))
    .filter(group => group.symbols.length);
}

module.exports = { searchSymbols };
