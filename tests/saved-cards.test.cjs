// Saved cards (spec 023): which cards form the collection of a notebook, and in which order.
const test = require('node:test');
const assert = require('node:assert/strict');
const { savedCards } = require('../src/main/saved-cards/domain/saved-cards.cjs');

const cut = (id, minute, extra = {}) => ({ id, kind: 'link', created: `2026-10-15T10:${minute}:00.000Z`, trashed: false, ...extra });
const note = (id, cuts, extra = {}) => ({ id, type: 'notes', notebookId: 'home', trashed: false, cuts, ...extra });
const ids = (notes, activeNotebook = 'home') => savedCards({ notes, activeNotebook }).map(card => card.id);

test('the collection has every kind of card of the active notebook, newest first', () => {
  const notes = [
    note('a', [cut('link', '01'), cut('image', '05', { kind: 'image' })]),
    note('b', [cut('pdf', '03', { kind: 'pdf' })]),
    note('work', [cut('elsewhere', '09')], { notebookId: 'work' }),
  ];
  assert.deepEqual(savedCards({ notes, activeNotebook: 'home' }), [{ id: 'image', noteId: 'a' }, { id: 'pdf', noteId: 'b' }, { id: 'link', noteId: 'a' }]);
  assert.deepEqual(ids(notes, 'work'), ['elsewhere']);
});

test('trashed cards and the cards of trashed notes are left out', () => {
  assert.deepEqual(ids([note('a', [cut('kept', '01'), cut('gone', '02', { trashed: true })]), note('b', [cut('hidden', '03')], { trashed: true })]), ['kept']);
  assert.deepEqual(ids([]), []);
});

test('cards saved at the same moment keep the last created first', () => {
  assert.deepEqual(ids([note('a', [cut('first', '01'), cut('second', '01')])]), ['second', 'first']);
});
