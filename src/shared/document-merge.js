// Joins two versions of a page written from the same base, paragraph by paragraph (spec 023). `theirs` gives the
// order. A paragraph changed on both sides keeps both texts, and one removed on a side stays if the other wrote in it.
(function (root) {
  const page = typeof module === 'object' && module.exports ? require('./editor-document.js') : root.pageDocument;
  // The same formatted text may come in other pieces or with its marks in another order, as when read from the screen.
  const plain = runs => page.runs(runs || []).reduce((pieces, { text, marks }) => {
    const key = JSON.stringify(marks), last = pieces.at(-1);
    if (last?.key === key) last.text += text; else if (text) pieces.push({ key, text });
    return pieces;
  }, []);
  const content = block => JSON.stringify([block.type, page.blockText(block), plain(block.runs), block.rows?.map(row => row.map(plain)), block.header]);
  const same = (one, other) => Boolean(one && other) && content(one) === content(other);
  const equal = (one, other) => one.length === other.length && one.every((block, index) => block.id === other[index].id && same(block, other[index]));
  function merge(base, mine, theirs) {
    if (equal(base, theirs)) return mine;
    if (equal(base, mine)) return theirs;
    const byId = doc => new Map(doc.map(block => [block.id, block])), before = byId(base), own = byId(mine), other = byId(theirs);
    const result = theirs.flatMap(block => {
      const written = own.get(block.id), old = before.get(block.id);
      if (!written) return same(old, block) ? [] : [block];
      if (same(written, block) || same(old, written)) return [block];
      return same(old, block) ? [written] : [block, { ...written, id: page.id() }];
    });
    // What only `mine` has goes after the paragraph that comes before it there.
    mine.forEach((block, index) => {
      if (other.has(block.id) || same(before.get(block.id), block)) return;
      const above = mine.slice(0, index).findLast(item => result.some(kept => kept.id === item.id));
      result.splice(above ? result.findIndex(kept => kept.id === above.id) + 1 : 0, 0, block);
    });
    return result;
  }
  const api = { merge, equal };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.documentMerge = api;
})(typeof window === 'object' ? window : globalThis);
