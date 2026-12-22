const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { Store } = require('../src/main/store.cjs');
const { createDailyDraftUseCases } = require('../src/main/daily-draft/compose.cjs');

function setup(t) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'caderninho-daily-draft-'));
  let now = Date.parse('2026-10-15T10:00:00');
  const store = new Store(directory, { now: () => now });
  const drafts = createDailyDraftUseCases({ store });
  t.after(() => { try { store.close(); } catch {} fs.rmSync(directory, { recursive: true, force: true }); });
  const notebookId = store.snapshot().activeNotebook;
  const noteCount = () => store.snapshot().notes.length;
  const advance = ms => { now += ms; };
  return { store, drafts, notebookId, noteCount, advance };
}

test('a notebook without typing has no daily note and opening it creates nothing', t => {
  const { drafts, notebookId, noteCount } = setup(t);
  const before = noteCount();
  assert.deepEqual(drafts.openDailyDraft({ notebookId }), { day: '2026-10-15', noteId: null });
  assert.equal(noteCount(), before);
});

test('the first character creates one ordinary note without moving the selection, and starting again reuses it', t => {
  const { store, drafts, notebookId, noteCount } = setup(t);
  const before = store.snapshot(), count = noteCount();
  const { day, noteId } = drafts.startDailyDraft({ notebookId });
  assert.equal(day, '2026-10-15');
  const after = store.snapshot(), note = after.notes.find(item => item.id === noteId);
  assert.equal(noteCount(), count + 1);
  assert.equal(note.type, 'notes');
  assert.equal(note.title, '', 'the daily note has no title until the user writes one');
  assert.equal(note.notebookId, notebookId);
  assert.equal(note.trashed, false);
  assert.deepEqual([after.activeView, after.activeNotebook, after.selected.notes], [before.activeView, before.activeNotebook, before.selected.notes]);
  assert.deepEqual(drafts.openDailyDraft({ notebookId }), { day: '2026-10-15', noteId });
  assert.equal(drafts.startDailyDraft({ notebookId }).noteId, noteId);
  assert.equal(noteCount(), count + 1);
});

test('each notebook has its own daily note and a new day starts blank', t => {
  const { store, drafts, notebookId, advance } = setup(t);
  const first = drafts.startDailyDraft({ notebookId }).noteId;
  store.dispatch('notebook:create', { name: 'Trabalho', color: store.snapshot().notebookColors[1] });
  const other = store.snapshot().activeNotebook;
  assert.deepEqual(drafts.openDailyDraft({ notebookId: other }), { day: '2026-10-15', noteId: null });
  const second = drafts.startDailyDraft({ notebookId: other }).noteId;
  assert.notEqual(second, first);
  assert.equal(store.snapshot().notes.find(note => note.id === second).notebookId, other);
  assert.equal(drafts.openDailyDraft({ notebookId }).noteId, first);
  advance(24 * 60 * 60 * 1000);
  assert.deepEqual(drafts.openDailyDraft({ notebookId }), { day: '2026-10-16', noteId: null });
  assert.notEqual(drafts.startDailyDraft({ notebookId }).noteId, first);
});

test('a trashed daily note leaves the day blank and the next character starts another one', t => {
  const { store, drafts, notebookId } = setup(t);
  const first = drafts.startDailyDraft({ notebookId }).noteId;
  store.dispatch('note:trash', { id: first });
  assert.equal(drafts.openDailyDraft({ notebookId }).noteId, null);
  const second = drafts.startDailyDraft({ notebookId }).noteId;
  assert.notEqual(second, first);
  store.dispatch('note:restore', { id: first });
  assert.equal(drafts.openDailyDraft({ notebookId }).noteId, second);
  store.dispatch('note:trash', { id: second }); store.dispatch('note:purge', { id: second });
  assert.equal(drafts.openDailyDraft({ notebookId }).noteId, null);
});

test('an unknown notebook is refused and nothing is written', t => {
  const { drafts, noteCount } = setup(t);
  const before = noteCount();
  assert.throws(() => drafts.startDailyDraft({ notebookId: 'missing' }), /Caderno inválido/);
  assert.equal(noteCount(), before);
});

test('the snapshot carries the active notebook daily note so the home page renders from one state', t => {
  const { store, drafts, notebookId } = setup(t);
  assert.deepEqual(store.snapshot().dailyDraft, { day: '2026-10-15', noteId: null, days: [] });
  const { noteId } = drafts.startDailyDraft({ notebookId });
  assert.deepEqual(store.snapshot().dailyDraft, { day: '2026-10-15', noteId, days: [] });
  store.dispatch('notebook:create', { name: 'Trabalho', color: store.snapshot().notebookColors[1] });
  assert.deepEqual(store.snapshot().dailyDraft, { day: '2026-10-15', noteId: null, days: [] });
});

// Spec 022: the snapshot tells the home page what to show for today.
test('the snapshot describes today for the active notebook, even while a past day is open', t => {
  const { store, drafts, notebookId, advance } = setup(t);
  store.dispatch('note:create', { type: 'reminders', title: 'Ligar para a marcenaria' });
  const reminder = store.snapshot().selected.reminders;
  store.dispatch('schedule:activate', { id: reminder, due: new Date('2026-10-16T14:00:00').toISOString() });
  advance(24 * 60 * 60 * 1000);
  const daily = drafts.startDailyDraft({ notebookId }).noteId;
  store.dispatch('note:update', { id: daily, body: 'Texto de hoje' });
  const here = store.snapshot().todayPage;
  assert.deepEqual(here.reminders.open.map(item => [item.title, item.notebook]), [['Ligar para a marcenaria', null]]);
  assert.deepEqual(here.recent.map(item => item.title), ['Ideias de hoje'], 'the daily note is already on the sheet');

  store.dispatch('notebook:create', { name: 'Trabalho', color: store.snapshot().notebookColors[1] });
  const there = store.snapshot().todayPage;
  assert.equal(there.reminders.open[0].notebook.id, notebookId);
  assert.deepEqual(there.recent, []);

  store.dispatch('day:select', { day: '2026-10-15' });
  assert.equal(store.snapshot().daily.day, '2026-10-15');
  assert.deepEqual(store.snapshot().todayPage, there);
});

test('the record of a past day does not depend on the active notebook', t => {
  const { store, advance } = setup(t);
  store.dispatch('note:create', { type: 'notes', title: 'Nota do primeiro caderno' });
  store.dispatch('notebook:create', { name: 'Trabalho', color: store.snapshot().notebookColors[1] });
  store.dispatch('note:create', { type: 'notes', title: 'Nota do trabalho' });
  const first = store.snapshot().notebooks[0].id;
  advance(24 * 60 * 60 * 1000);
  store.dispatch('day:select', { day: '2026-10-15' });
  const recorded = store.snapshot().daily.overview;
  assert.deepEqual(recorded.recentNotes.slice(0, 2).map(note => note.title).sort(), ['Nota do primeiro caderno', 'Nota do trabalho']);
  store.dispatch('notebook:select', { id: first });
  assert.deepEqual(store.snapshot().daily.overview, recorded);
});

test('only the home kanban folds, and sections folded before spec 022 are shown again', t => {
  const { store } = setup(t);
  const retired = ['latest', 'draft', 'graph', 'reminders', 'notes'];
  for (const strip of retired) store.setSetting('home_fold_' + strip, '1');
  store.dispatch('home:fold', { strip: 'pipeline', folded: true });
  assert.deepEqual(store.snapshot().homeFolded, { pipeline: true });
  for (const strip of retired) assert.throws(() => store.dispatch('home:fold', { strip, folded: true }), /Faixa inválida/, strip);
  assert.throws(() => store.dispatch('home:fold', { strip: 'pipeline', folded: 'yes' }), /Faixa inválida/);
  const reopened = new Store(store.directory, { now: store.now });
  t.after(() => reopened.close());
  for (const strip of retired) assert.equal(reopened.getSetting('home_fold_' + strip), undefined, strip);
  assert.deepEqual(reopened.snapshot().homeFolded, { pipeline: true });
});

// Spec 017: empty daily notes of past days go to the trash.
const DAY = 24 * 60 * 60 * 1000;
const noteOf = (store, id) => store.snapshot().notes.find(note => note.id === id);

test('an erased daily note goes to the trash once its day is over', t => {
  const { store, drafts, notebookId, advance } = setup(t);
  const { noteId } = drafts.startDailyDraft({ notebookId });
  store.dispatch('note:update', { id: noteId, body: 'a' });
  store.dispatch('note:update', { id: noteId, body: ' \n ' });
  advance(DAY);
  assert.deepEqual(drafts.closePastDailyDrafts(), { trashed: [noteId] });
  const note = noteOf(store, noteId);
  assert.equal(note.trashed, true);
  assert.equal(note.deletedAt, new Date(Date.parse('2026-10-16T10:00:00')).toISOString());
});

test('past daily notes with text, a title or an active media card are kept; a trashed card does not count', t => {
  const { store, drafts, notebookId, advance } = setup(t);
  const notebook = name => { store.dispatch('notebook:create', { name, color: store.snapshot().notebookColors[1] }); return store.snapshot().activeNotebook; };
  const withText = drafts.startDailyDraft({ notebookId }).noteId;
  store.dispatch('note:update', { id: withText, body: 'reunião às 10' });
  const withTitle = drafts.startDailyDraft({ notebookId: notebook('Título') }).noteId;
  store.dispatch('note:update', { id: withTitle, title: 'Ideias', body: '' });
  const withMedia = drafts.startDailyDraft({ notebookId: notebook('Mídia') }).noteId;
  store.dispatch('cut:create', { id: 'kept-card', noteId: withMedia, kind: 'link' });
  const trashedCard = drafts.startDailyDraft({ notebookId: notebook('Card na lixeira') }).noteId;
  store.dispatch('cut:create', { id: 'gone-card', noteId: trashedCard, kind: 'link' });
  store.dispatch('cut:trash', { id: 'gone-card' });
  advance(DAY);
  assert.deepEqual(drafts.closePastDailyDrafts(), { trashed: [trashedCard] });
  for (const id of [withText, withTitle, withMedia]) assert.equal(noteOf(store, id).trashed, false, id);
});

test("today's daily note is never swept, even when empty", t => {
  const { store, drafts, notebookId } = setup(t);
  const { noteId } = drafts.startDailyDraft({ notebookId });
  assert.deepEqual(drafts.closePastDailyDrafts(), { trashed: [] });
  assert.equal(noteOf(store, noteId).trashed, false);
  assert.deepEqual(drafts.openDailyDraft({ notebookId }), { day: '2026-10-15', noteId });
});

test('empty daily notes of every notebook and every past day are swept once', t => {
  const { store, drafts, notebookId, advance } = setup(t);
  const first = drafts.startDailyDraft({ notebookId }).noteId;
  store.dispatch('notebook:create', { name: 'Trabalho', color: store.snapshot().notebookColors[1] });
  const work = store.snapshot().activeNotebook;
  const second = drafts.startDailyDraft({ notebookId: work }).noteId;
  advance(DAY);
  const third = drafts.startDailyDraft({ notebookId }).noteId;
  advance(3 * DAY);
  assert.deepEqual(new Set(drafts.closePastDailyDrafts().trashed), new Set([first, second, third]));
  assert.deepEqual(drafts.closePastDailyDrafts(), { trashed: [] });
});

test('a swept daily note the user restores stays restored', t => {
  const { store, drafts, notebookId, advance } = setup(t);
  const { noteId } = drafts.startDailyDraft({ notebookId });
  advance(DAY);
  drafts.closePastDailyDrafts();
  store.dispatch('note:restore', { id: noteId });
  advance(DAY);
  assert.deepEqual(drafts.closePastDailyDrafts(), { trashed: [] });
  assert.equal(noteOf(store, noteId).trashed, false);
});

test('a swept daily note leaves the same trace as trashing a note by hand', t => {
  const { store, drafts, notebookId, advance } = setup(t);
  const swept = drafts.startDailyDraft({ notebookId }).noteId;
  store.dispatch('note:create', {});
  const manual = store.snapshot().selected.notes;
  advance(DAY);
  drafts.closePastDailyDrafts();
  store.dispatch('note:trash', { id: manual });
  const trace = id => { const note = noteOf(store, id); return { trashed: note.trashed, deletedAt: note.deletedAt, updated: note.updated, events: store.db.prepare("SELECT action, at FROM activity_events WHERE entity_type='note' AND entity_id=? AND action='trash'").all(id).map(row => ({ ...row })) }; };
  assert.deepEqual(trace(swept), trace(manual));
});

// Spec 023: the previous days stay on the sheet, and the saved cards form one collection.
const link = (store, noteId, id) => store.dispatch('cut:create', { id, noteId, kind: 'link', url: 'https://example.com', title: id });

test('after the day turn, yesterday is the first previous day and today is blank', t => {
  const { store, drafts, notebookId, advance } = setup(t);
  const write = body => { const { noteId } = drafts.startDailyDraft({ notebookId }); store.dispatch('note:update', { id: noteId, body }); return noteId; };
  const first = write('Primeiro dia'); advance(DAY);
  const second = write('Segundo dia'); advance(DAY);
  assert.deepEqual(store.snapshot().dailyDraft, { day: '2026-10-17', noteId: null, days: [{ day: '2026-10-16', noteId: second }, { day: '2026-10-15', noteId: first }] });
  assert.equal(store.snapshot().todayPage.recent.some(page => [first, second].includes(page.id)), false, 'daily notes are on the sheet');
  store.dispatch('note:trash', { id: second });
  assert.deepEqual(store.snapshot().dailyDraft.days.map(item => item.noteId), [first]);
  store.dispatch('notebook:create', { name: 'Trabalho', color: store.snapshot().notebookColors[1] });
  assert.deepEqual(store.snapshot().dailyDraft.days, []);
});

test('a previous day counts when it has a title, a text or a card', t => {
  const { store, drafts, notebookId, advance } = setup(t);
  const day = change => { const { noteId } = drafts.startDailyDraft({ notebookId }); change(noteId); advance(DAY); return noteId; };
  day(id => store.dispatch('note:update', { id, body: '  \n ' }));
  const titled = day(id => store.dispatch('note:update', { id, title: 'Reunião' }));
  const saved = day(id => link(store, id, 'video'));
  day(() => {});
  assert.deepEqual(store.snapshot().dailyDraft.days.map(item => item.noteId), [saved, titled]);
  drafts.closePastDailyDrafts();
  const { dailyDraft, savedCards } = store.snapshot();
  assert.deepEqual(dailyDraft.days.map(item => item.noteId), [saved, titled]);
  assert.deepEqual(savedCards, [{ id: 'video', noteId: saved }]);
});

test('the snapshot lists the saved cards of the active notebook, and a restored one comes back', t => {
  const { store, notebookId, advance } = setup(t);
  const id = store.snapshot().selected.notes;
  link(store, id, 'older'); advance(1000); link(store, id, 'newer');
  const saved = () => store.snapshot().savedCards.map(card => card.id);
  assert.deepEqual(saved(), ['newer', 'older']);
  store.dispatch('cut:trash', { id: 'newer' }); assert.deepEqual(saved(), ['older']);
  store.dispatch('cut:restore', { id: 'newer' }); assert.deepEqual(saved(), ['newer', 'older']);
  store.dispatch('note:trash', { id }); assert.deepEqual(saved(), []);
  store.dispatch('note:restore', { id }); assert.deepEqual(saved(), ['newer', 'older']);
  store.dispatch('notebook:create', { name: 'Trabalho', color: store.snapshot().notebookColors[1] });
  assert.deepEqual(saved(), []);
  store.dispatch('notebook:select', { id: notebookId }); assert.deepEqual(saved(), ['newer', 'older']);
});

test('the page of saved cards can be opened, and the app still starts on the home page', t => {
  const { store } = setup(t);
  store.dispatch('view:select', { view: 'saved' });
  assert.equal(store.snapshot().activeView, 'saved');
  const reopened = new Store(store.directory, { now: store.now });
  t.after(() => reopened.close());
  reopened.startSession();
  assert.equal(reopened.snapshot().activeView, 'home');
});
