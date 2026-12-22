// Composition of the Daily draft context: the SQLite adapter wired into the use cases the IPC layer calls.
const { SqliteDailyDraftRepository } = require('./infrastructure/sqlite-daily-draft-repository.cjs');
const { openDailyDraft } = require('./application/open-daily-draft.cjs');
const { startDailyDraft } = require('./application/start-daily-draft.cjs');
const { listDailyNotes } = require('./application/list-daily-notes.cjs');
const { closePastDailyDrafts } = require('./application/close-past-daily-drafts.cjs');

function createDailyDraftUseCases({ store }) {
  const repository = new SqliteDailyDraftRepository(store);
  return {
    openDailyDraft: openDailyDraft(repository),
    startDailyDraft: startDailyDraft(repository),
    closePastDailyDrafts: closePastDailyDrafts(repository),
  };
}

// Read model for the snapshot: today's daily note, the previous days to show, and which notes are daily notes.
function dailyDraftState(store, notebookId) {
  const repository = new SqliteDailyDraftRepository(store), { all, filled } = listDailyNotes(repository)({ notebookId });
  return { dailyDraft: { ...openDailyDraft(repository)({ notebookId }), days: filled }, dailyNoteIds: all.map(item => item.noteId) };
}

module.exports = { createDailyDraftUseCases, dailyDraftState };
