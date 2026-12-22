// Query: listDailyNotes({ notebookId }) -> { all, filled }, newest first, without trashed notes.
// Spec 023: `all` are the daily notes of the notebook; `filled` are the ones of past days that have something to show.
const { isEmptyDailyNote } = require('../domain/daily-draft.cjs');

function listDailyNotes(repository) {
  return ({ notebookId }) => {
    const today = repository.today(), notes = repository.dailyNotes(notebookId), reference = ({ day, noteId }) => ({ day, noteId });
    return { all: notes.map(reference), filled: notes.filter(note => note.day < today && !isEmptyDailyNote(note)).map(reference) };
  };
}

module.exports = { listDailyNotes };
