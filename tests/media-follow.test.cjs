// A card keeps its place in the text when the text around it changes (spec 023).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { Store } = require('../src/main/store.cjs');
const layout = require('../src/shared/media-layout/domain/layout.js');
const page = require('../src/shared/editor-document.js');

const block = (id, text = id, type = 'paragraph') => ({ id, type, runs: page.plainRuns(text) });
const outline = doc => page.outline({ editorDoc: doc });
const card = (id, anchor, extra = {}) => ({ id, groupId: id, position: 0, anchor, side: 'right', width: 240, ...extra });
const anchors = (items, before, after) => layout.follow(items, before, after).map(item => item.anchor);

test('a card follows its paragraph when lines are added, removed or moved', () => {
  const [a, b, c, d] = ['a', 'b', 'c', 'd'].map(id => block(id));
  assert.deepEqual(anchors([card('x', 1)], outline([a, b]), outline([c, d, a, b])), [3], 'added above');
  assert.deepEqual(anchors([card('x', 2)], outline([a, b, c]), outline([c])), [0], 'removed above');
  assert.deepEqual(anchors([card('x', 0)], outline([a, b, c]), outline([b, c, a])), [2], 'moved');
  assert.deepEqual(anchors([card('x', 1)], outline([a, b, c]), outline([a, block('b', 'first half'), block('new', 'second half'), c])), [1], 'split');
  assert.deepEqual(anchors([card('x', 1)], outline([block('p', ''), block('q', '')]), outline([block('p', ''), block('n', ''), block('q', '')])), [2], 'blank lines are told apart');
});

test('a card whose paragraph was removed goes to the nearest one above, or to the first', () => {
  const [a, b, c] = ['a', 'b', 'c'].map(id => block(id));
  assert.deepEqual(anchors([card('x', 2)], outline([a, b, c]), outline([a, b])), [1]);
  assert.deepEqual(anchors([card('x', 1)], outline([a, b, c]), outline([a, c])), [0]);
  assert.deepEqual(anchors([card('x', 0)], outline([a, b]), outline([b])), [0]);
  assert.deepEqual(anchors([card('x', 0)], outline([a]), outline([])), [0]);
});

test('cards of one paragraph and of one group stay together, and blocks of many lines count each line', () => {
  const [a, b] = ['a', 'b'].map(id => block(id)), code = block('code', 'one\ntwo', 'code');
  const items = [card('x', 1, { groupId: 'g' }), card('y', 1, { groupId: 'g', position: 1 }), card('z', 1)];
  assert.deepEqual(anchors(items, outline([a, b]), outline([a, code, b])), [5, 5, 5]);
  assert.deepEqual(layout.follow(items, outline([a, b]), outline([a, code, b])).map(item => [item.groupId, item.position]), [['g', 0], ['g', 1], ['z', 0]]);
  assert.deepEqual(anchors([card('x', 2)], outline([a, code, b]), outline([b, a, code])), [3], 'a line inside the block');
  assert.deepEqual(anchors([card('x', 99)], outline([a, b]), outline([a, code, b])), [5], 'a line past the end is the last one');
});

test('without block ids the change of lines decides', () => {
  const plain = body => page.outline({ editorDoc: null, body });
  assert.deepEqual(anchors([card('x', 1), card('y', 0)], plain('a\nb\nc'), plain('a\nnew\nb\nc')), [2, 0]);
  assert.deepEqual(anchors([card('x', 1)], plain('a\nb\nc'), outline(page.fromPlain('new\na\nb\nc'))), [2], 'first save as a structured page');
  assert.deepEqual(anchors([card('x', 1)], plain('a\nb'), plain('a\nchanged')), [1]);
});

function openStore(t) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'media-follow-'));
  const current = { store: new Store(directory) };
  current.reopen = () => { current.store.close(); current.store = new Store(directory); };
  t.after(() => { current.store.close(); fs.rmSync(directory, { recursive: true, force: true }); });
  return current;
}

test('saving text above a card keeps it at its paragraph after reopening, trashed cards included', t => {
  const app = openStore(t), id = app.store.snapshot().selected.notes;
  const doc = [block('a'), block('b')];
  app.store.dispatch('note:update', { id, editorDoc: doc });
  for (const cut of ['kept', 'trashed']) app.store.dispatch('cut:create', { id: cut, noteId: id, kind: 'link', url: 'https://example.com', placement: { kind: 'block', anchor: 1, side: 'right' } });
  app.store.dispatch('cut:trash', { id: 'trashed' });
  app.store.dispatch('note:update', { id, editorDoc: [block('new'), ...doc] });
  app.reopen();
  app.store.dispatch('cut:restore', { id: 'trashed' });
  const cuts = app.store.snapshot().notes.find(note => note.id === id).cuts;
  assert.deepEqual(cuts.map(cut => [cut.id, cut.anchor]), [['kept', 2], ['trashed', 2]]);
});

test('an undo that already restored the places does not move the cards again', t => {
  const app = openStore(t), id = app.store.snapshot().selected.notes;
  app.store.dispatch('note:update', { id, editorDoc: [block('new'), block('a')] });
  app.store.dispatch('cut:create', { id: 'x', noteId: id, kind: 'link', url: 'https://example.com', placement: { kind: 'block', anchor: 0, side: 'right' } });
  app.store.dispatch('note:update', { id, editorDoc: [block('a')], cardsPlaced: true });
  assert.equal(app.store.snapshot().notes.find(note => note.id === id).cuts[0].anchor, 0);
});
