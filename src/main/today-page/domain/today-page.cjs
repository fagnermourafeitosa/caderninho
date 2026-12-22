// Today page (spec 022): what the home page shows for today. A pure read model over the snapshot data;
// it owns no data and never touches the recorded pages of past days.
const RECENT_TYPES = ['notes', 'boards'], RECENT_LIMIT = 3;

const rowTitle = note => note.title.trim() || note.body.split('\n').map(line => line.trim()).find(Boolean) || 'Sem título';

// `notes` comes in creation order, so on equal times the last created goes first.
function recentPages({ notes, activeNotebook, dailyNoteIds }) {
  return notes
    .map((note, index) => ({ note, index }))
    .filter(({ note }) => RECENT_TYPES.includes(note.type) && !note.trashed && note.notebookId === activeNotebook && !dailyNoteIds.includes(note.id))
    .sort((a, b) => Date.parse(b.note.updated) - Date.parse(a.note.updated) || b.index - a.index)
    .slice(0, RECENT_LIMIT)
    .map(({ note }) => ({ id: note.id, type: note.type, title: rowTitle(note), updated: note.updated }));
}

// Reminders come from every notebook, so a row names its notebook when it is not the active one.
function todayReminders({ reminders, notes, notebooks, activeNotebook }) {
  const notebookOf = new Map(notes.map(note => [note.id, note.notebookId]));
  const row = reminder => {
    const book = notebooks.find(item => item.id === notebookOf.get(reminder.id));
    return {
      id: reminder.id, title: reminder.title, due: reminder.due, expired: Boolean(reminder.expired), sourceActionId: reminder.sourceActionId || null,
      notebook: book && book.id !== activeNotebook ? { id: book.id, name: book.name } : null,
    };
  };
  const byTime = [...reminders].sort((a, b) => Date.parse(a.due) - Date.parse(b.due));
  const open = byTime.filter(reminder => !reminder.fired);
  return {
    open: [...open.filter(reminder => reminder.expired), ...open.filter(reminder => !reminder.expired)].map(row),
    rung: byTime.filter(reminder => reminder.fired).map(row),
  };
}

function todayPage(input) {
  return { reminders: todayReminders(input), recent: recentPages(input) };
}

module.exports = { todayPage };
