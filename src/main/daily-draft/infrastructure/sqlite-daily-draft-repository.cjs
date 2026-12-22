// SQLite adapter of the Daily draft context: the (notebook, day) -> note mapping.
// The note itself is an ordinary note inserted through the notes store.
const { randomUUID } = require('node:crypto');
const { getNotebook } = require('../../notebooks.cjs');
const NOTE_LIMIT = 3000;
function installDailyDrafts(store) {
  store.db.exec(`CREATE TABLE IF NOT EXISTS daily_drafts(notebook_id TEXT NOT NULL REFERENCES notebooks(id) ON DELETE CASCADE, day TEXT NOT NULL, note_id TEXT NOT NULL REFERENCES notes(id) ON DELETE CASCADE, created_at TEXT NOT NULL, PRIMARY KEY(notebook_id, day));
    CREATE INDEX IF NOT EXISTS daily_drafts_note ON daily_drafts(note_id);`);
  // Only the home kanban still folds (specs 012 and 022): a section folded before must not stay hidden.
  store.db.prepare("DELETE FROM settings WHERE key IN ('home_fold_latest','home_fold_draft','home_fold_graph','home_fold_reminders','home_fold_notes')").run();
}

class SqliteDailyDraftRepository {
  constructor(store) { this.store = store; }
  today() { return this.store.dayKey(); }
  stamp() { return new Date(this.store.now()).toISOString(); }
  transaction(work) { return this.store.transaction(work); }
  notebook(notebookId) {
    try { return getNotebook(this.store, notebookId); } catch { throw new Error('Caderno inválido.'); }
  }
  createNote(notebookId) {
    if (this.store.db.prepare('SELECT count(*) AS total FROM notes').get().total >= NOTE_LIMIT) throw new Error('Limite de 3.000 páginas atingido.');
    const id = randomUUID(), stamp = this.stamp();
    this.store.insert({ id, type: 'notes', title: '', body: '', notebookId, created: stamp, updated: stamp });
    return id;
  }
  save(notebookId, day, noteId) {
    this.store.db.prepare('INSERT INTO daily_drafts(notebook_id,day,note_id,created_at) VALUES(?,?,?,?) ON CONFLICT(notebook_id,day) DO UPDATE SET note_id=excluded.note_id,created_at=excluded.created_at').run(notebookId, day, noteId, this.stamp());
  }
  find(notebookId, day) {
    const row = this.store.db.prepare('SELECT d.note_id, n.trashed FROM daily_drafts d JOIN notes n ON n.id = d.note_id WHERE d.notebook_id = ? AND d.day = ?').get(notebookId, day);
    return row ? { noteId: row.note_id, trashed: Boolean(row.trashed) } : null;
  }
  // Live daily notes of days before `today`, with what decides whether they are empty.
  pastDrafts(today) { return this.live('d.day < ? ORDER BY d.day, d.notebook_id', today); }
  // Every live daily note of a notebook, today's included, newest first.
  dailyNotes(notebookId) { return this.live('d.notebook_id = ? ORDER BY d.day DESC', notebookId); }
  live(filter, value) {
    return this.store.db.prepare(`SELECT d.notebook_id, d.day, d.note_id, n.title, n.body,
      (SELECT count(*) FROM cuts c WHERE c.note_id = d.note_id AND c.trashed = 0) AS media
      FROM daily_drafts d JOIN notes n ON n.id = d.note_id WHERE n.trashed = 0 AND ${filter}`).all(value)
      .map(row => ({ notebookId: row.notebook_id, day: row.day, noteId: row.note_id, title: row.title, body: row.body, media: row.media }));
  }
  // The same trash as the note:trash action. The mapping goes too, so a note the user restores is an
  // ordinary note and is not swept again.
  trash({ notebookId, day, noteId }) {
    this.store.trashNote(noteId, this.stamp());
    this.store.db.prepare('DELETE FROM daily_drafts WHERE notebook_id=? AND day=?').run(notebookId, day);
  }
}

module.exports = { installDailyDrafts, SqliteDailyDraftRepository };
