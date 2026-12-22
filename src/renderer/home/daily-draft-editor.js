// Daily notes on the home page (specs 012 and 023): today's note, created on the first typed character, and the
// ones of previous days. Each has its own editor, timer and queue of saves, and is saved as the user types.
const DRAFT_SAVE_MS = 400;
// The drafts on the page, plus the ones whose text is not saved yet: a page drawn again shows that text.
let homeDrafts = [], homeCloseRefused = false;
const homeError = error => toast(error.message.replace(/^Error invoking remote method '[^']+': Error: /, ''), 8000);
const homeDraftOnPage = draft => Boolean(draft?.session?.host.isConnected);
const todayDraft = () => homeDrafts.find(draft => homeDraftOnPage(draft) && draft.day === state.daily.today);
// `doc` is what the store has not confirmed yet, written over `base`; `busy` counts the cards being imported.
function mountHomeDraft(section, { day, noteId, label, placeholder }) {
  const note = noteId ? state.notes.find(item => item.id === noteId && !item.trashed) : null;
  let draft = homeDrafts.find(item => (noteId ? item.noteId === noteId : !item.noteId && item.notebookId === state.activeNotebook));
  if (!draft) homeDrafts.push(draft = { noteId: note?.id || null, notebookId: state.activeNotebook, doc: null, base: [], busy: 0, timer: null, starting: null, saving: Promise.resolve(), session: null });
  Object.assign(draft, { day, section, session: null });
  if (draft.doc) joinNewerText(draft); else draft.base = note ? note.editorDoc || pageDocument.fromPlain(note.body || '') : [];
  draft.session = createTaskEditor(section.querySelector('.home-editor'), {
    doc: draft.doc || draft.base, label, placeholder,
    onChange: next => { draft.doc = next; homeCloseRefused = false; clearTimeout(draft.timer); draft.timer = setTimeout(() => saveHomeDraft(draft), DRAFT_SAVE_MS); },
    onRender: () => { if (draft.session) mountHomeCards(draft); },
    onMedia: media => importHomeMedia(draft, media),
  });
  draft.session.host.classList.add('home-editor');
  mountHomeCards(draft);
  section.querySelector('[data-home-draft-open]').onclick = () => openHomeDraft(draft);
}
async function openHomeDraft(draft) {
  await flushHomeDraft();
  if (!homeDraftPending() && draft.noteId && await action('note:select', { id: draft.noteId })) { view = state.activeView; render(); }
}
// Before the page is drawn again: the editors go, the drafts still being saved stay.
function releaseHomeDrafts() {
  for (const draft of homeDrafts) { draft.session?.destroy(); if (draft.timer) saveHomeDraft(draft); }
  homeDrafts = homeDrafts.filter(draft => draft.doc || draft.busy);
}
async function startHomeDraft(draft) {
  if (draft.noteId) return true;
  try {
    const started = await window.notebook.dailyDraftStart(draft.notebookId);
    draft.noteId = started.noteId; state = started.state;
    draft.section.querySelector('[data-home-draft-open]').disabled = false;
    return true;
  } catch (error) { homeError(error); return false; }
}
// The note may have changed on its own page while this text waited: both are kept, and the editor shows the result.
function joinNewerText(draft) {
  const note = state.notes.find(item => item.id === draft.noteId); if (!note) return;
  const stored = note.editorDoc || pageDocument.reconcile(draft.base, note.body || ''), joined = documentMerge.merge(draft.base, draft.doc, stored);
  draft.base = stored; if (documentMerge.equal(joined, draft.doc)) return;
  draft.doc = joined; if (!homeDraftOnPage(draft)) return;
  const caret = homeCaret(); draft.session.render(joined); draft.session.changed(); restoreHomeCaret(caret);
}
// The first text starts the daily note; later saves update it. The text is dropped only when the save is confirmed.
async function writeHomeDraft(draft) {
  if (!draft.doc) return true;
  if (!draft.noteId && !draft.busy && !pageDocument.text(draft.doc).trim()) { draft.doc = null; return true; }
  if (!await startHomeDraft(draft)) return false;
  const result = await enqueueNoteMutation(() => storeHomeDraft(draft), draft.noteId);
  return result === 'again' ? writeHomeDraft(draft) : result;
}
// Compares and saves in one step of the queue, so no other edit comes between them.
async function storeHomeDraft(draft) {
  joinNewerText(draft);
  const { doc, noteId } = draft, shown = () => view === 'notes' && currentNote()?.id === noteId && $('#note-body');
  if (!await performAction('note:update', { id: noteId, body: pageDocument.text(doc), editorDoc: doc })) return false;
  // The page of this note is open with the text from before this save: it is drawn again, and its undo starts from
  // here. A key pressed during the save already queued that older text, so this one is joined to it once more.
  if (shown()) {
    if (pendingNoteMutations.get(noteId) > 1) return 'again';
    const selection = $('#page-content').contains(document.activeElement) && editorSelection();
    pageHistories.delete(noteId); render(); restoreEditorSelection(selection);
  }
  draft.base = state.notes.find(note => note.id === noteId).editorDoc;
  if (draft.doc === doc) draft.doc = null;
  return true;
}
// The work of one draft runs one step after another, so a save and a paste keep their order.
function queueHomeDraft(draft, work) { return draft.saving = draft.saving.then(work); }
function saveHomeDraft(draft) {
  clearTimeout(draft.timer); draft.timer = null;
  return queueHomeDraft(draft, () => writeHomeDraft(draft));
}
const homeDraftPending = () => homeDrafts.some(draft => draft.timer || draft.doc || draft.busy);
const flushHomeDraft = () => Promise.all(homeDrafts.map(saveHomeDraft));
// The caret by note, block and offset, to put it back after the page is drawn again.
function homeCaret() {
  const draft = homeDrafts.find(item => item.session?.host.contains(document.activeElement)), node = getSelection().anchorNode;
  const span = (node?.nodeType === 1 ? node : node?.parentElement)?.closest('.line-text');
  return draft && { noteId: draft.noteId, block: span?.closest('.writing-line').dataset.blockId, offset: span ? caretOffset(span) : 0 };
}
function restoreHomeCaret(caret) {
  if (!caret) return;
  const draft = caret.noteId ? homeDrafts.find(item => homeDraftOnPage(item) && item.noteId === caret.noteId) : todayDraft();
  const line = [...draft?.session.host.querySelectorAll('.writing-line') || []].find(item => item.dataset.blockId === caret.block);
  if (line) putCaret(editableText(line), caret.offset); else draft?.session.focus();
}
// Closing the window or quitting waits for the pending saves, then closes again. When they fail, the window stays
// open with the text and says so; closing once more leaves, as for a note page that could not be saved.
window.addEventListener('beforeunload', event => {
  if (!homeDraftPending() || homeCloseRefused) return;
  event.preventDefault(); event.returnValue = false;
  flushHomeDraft().then(() => {
    if (!homeDraftPending()) { window.close(); return; }
    homeCloseRefused = true; toast('O último texto não foi salvo. Copie-o antes de fechar de novo.', 12000);
  });
});
