// Two versions of one page written from the same base become one, and no text is lost (spec 023).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const page = require('../src/shared/editor-document.js');
const { merge } = require('../src/shared/document-merge.js');

const block = (id, text = id) => ({ id, type: 'paragraph', runs: page.plainRuns(text) });
const [a, b, c] = ['a', 'b', 'c'].map(id => block(id));
const merged = (base, mine, theirs) => page.text(merge(base, mine, theirs)).split('\n');

test('one side alone is kept as it is', () => {
  const mine = [c, block('a', 'a2')], theirs = [block('a', 'a3')];
  assert.equal(merge([a, b, c], mine, [a, b, c]), mine);
  assert.deepEqual(merge([a, b, c], [a, b, c], theirs), theirs);
});
test('changes in different paragraphs are joined in place', () => {
  assert.deepEqual(merged([a, b, c], [block('a', 'a mine'), b, c], [a, b, block('c', 'c theirs')]), ['a mine', 'b', 'c theirs']);
  assert.deepEqual(merged([a, b], [a, block('m', 'mine'), b], [a, b, block('t', 'theirs')]), ['a', 'mine', 'b', 'theirs']);
  assert.deepEqual(merged([a], [block('m', 'mine'), block('n', 'next'), a], [a, block('t', 'theirs')]), ['mine', 'next', 'a', 'theirs']);
});
test('a paragraph changed on both sides keeps both texts, with ids of their own', () => {
  const result = merge([a, b], [block('a', 'a mine'), b], [block('a', 'a theirs'), b]);
  assert.deepEqual(result.map(page.blockText), ['a theirs', 'a mine', 'b']);
  assert.equal(new Set(result.map(item => item.id)).size, 3);
  assert.deepEqual(merged([a], [block('a', 'same')], [block('a', 'same'), b]), ['same', 'b']);
});
test('a removed paragraph stays removed, unless the other side wrote in it', () => {
  assert.deepEqual(merged([a, b, c], [a, c], [a, b, block('c', 'c theirs')]), ['a', 'c theirs']);
  assert.deepEqual(merged([a, b, c], [a, b, block('c', 'c mine')], [a, c]), ['a', 'c mine']);
  assert.deepEqual(merged([a, b], [a], [a, block('b', 'b theirs')]), ['a', 'b theirs']);
  assert.deepEqual(merged([a, b, c], [a, block('b', 'b mine'), c], [a, c]), ['a', 'b mine', 'c']);
});
test('a page that got its text elsewhere, with no paragraph in common, keeps everything', () => {
  assert.deepEqual(merged([], [block('m', 'mine')], [block('t', 'theirs')]), ['mine', 'theirs']);
});
test('the same formatted text in other pieces is not a change', () => {
  const rich = runs => ({ id: 'r', type: 'paragraph', runs }), link = 'https://example.test';
  const stored = rich([{ text: 'forte', marks: { bold: true, italic: true } }, { text: 'link', marks: { link: link + '/' } }, { text: '', marks: {} }]);
  const read = rich([{ text: 'for', marks: { italic: true, bold: true } }, { text: 'te', marks: { italic: true, bold: true } }, { text: 'link', marks: { link } }]);
  assert.deepEqual(merged([a, stored], [block('a', 'a mine'), read], [a, block('r', 'theirs')]), ['a mine', 'theirs']);
  assert.deepEqual(merged([a, stored], [block('a', 'a mine'), rich([{ text: 'fortelink', marks: {} }])], [a, block('r', 'theirs')]), ['a mine', 'theirs', 'fortelink']);
});
