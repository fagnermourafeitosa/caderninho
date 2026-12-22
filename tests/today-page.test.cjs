const test = require('node:test');
const assert = require('node:assert/strict');
const { todayPage } = require('../src/main/today-page/domain/today-page.cjs');

const notebooks = [{ id: 'home', name: 'Pessoal' }, { id: 'work', name: 'Trabalho' }];
const page = (id, updated, extra = {}) => ({ id, type: 'notes', title: id, body: '', notebookId: 'home', updated: `2026-10-15T${updated}:00.000Z`, trashed: false, ...extra });
const today = input => todayPage({ reminders: [], notes: [], notebooks, activeNotebook: 'home', dailyNoteIds: [], ...input });

test('recent pages are the three latest notes and boards of the active notebook, without any daily note', () => {
  const notes = [
    page('oldest', '08:00'), page('older', '09:00'), page('board', '10:00', { type: 'boards' }), page('newest', '11:00'),
    page('daily', '12:00'), page('elsewhere', '12:10', { notebookId: 'work' }), page('trashed', '12:20', { trashed: true }),
    page('alarm', '12:30', { type: 'reminders' }), page('pipeline', '12:40', { type: 'tasks' }),
  ];
  assert.deepEqual(today({ notes, dailyNoteIds: ['daily'] }).recent, [
    { id: 'newest', type: 'notes', title: 'newest', updated: '2026-10-15T11:00:00.000Z' },
    { id: 'board', type: 'boards', title: 'board', updated: '2026-10-15T10:00:00.000Z' },
    { id: 'older', type: 'notes', title: 'older', updated: '2026-10-15T09:00:00.000Z' },
  ]);
  assert.deepEqual(today({ notes, activeNotebook: 'work' }).recent.map(item => item.id), ['elsewhere']);
  assert.deepEqual(today({ notes: [page('daily', '12:00'), page('yesterday', '11:00')], dailyNoteIds: ['daily', 'yesterday'] }).recent, []);
});

test('an untitled recent page shows its first written line', () => {
  const titleOf = extra => today({ notes: [page('note', '10:00', extra)] }).recent[0].title;
  assert.equal(titleOf({ title: '  Orçamento  ', body: 'Outra linha' }), 'Orçamento');
  assert.equal(titleOf({ title: ' ', body: '\n   \n  Ligar para a marcenaria\nMedir a janela' }), 'Ligar para a marcenaria');
  assert.equal(titleOf({ title: '', body: ' \n ' }), 'Sem título');
});

test('reminders split into open ones, with the late ones first, and the ones that already rang', () => {
  const reminder = (id, time, extra = {}) => ({ id, title: id, due: `2026-10-15T${time}:00.000Z`, fired: false, ...extra });
  const notes = [page('late', '08:00'), page('other', '08:00', { notebookId: 'work' }), ...['a', 'b', 'c', 'd', 'e', 'rang-late', 'rang-early'].map(id => page(id, '08:00'))];
  const { open, rung } = today({ notes, reminders: [
    reminder('rang-late', '09:30', { fired: true }), reminder('rang-early', '08:30', { fired: true }),
    reminder('b', '15:00'), reminder('a', '14:00'), reminder('late', '16:00', { expired: true, sourceActionId: 'action-1' }),
    reminder('other', '14:30', { notebookId: 'work' }), reminder('c', '17:00'), reminder('d', '18:00'), reminder('e', '19:00'),
  ] }).reminders;
  assert.deepEqual(open.map(item => item.id), ['late', 'a', 'other', 'b', 'c', 'd', 'e'], 'none is dropped');
  assert.deepEqual(rung.map(item => item.id), ['rang-early', 'rang-late']);
  assert.deepEqual(open[0], { id: 'late', title: 'late', due: '2026-10-15T16:00:00.000Z', expired: true, sourceActionId: 'action-1', notebook: null });
  assert.deepEqual(open[2], { id: 'other', title: 'other', due: '2026-10-15T14:30:00.000Z', expired: false, sourceActionId: null, notebook: { id: 'work', name: 'Trabalho' } });
});
