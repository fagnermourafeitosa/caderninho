// Home: the cards inside the text of each day (spec 023), drawn by the functions of the note page.
// They are not part of the text: reading, saving and undo ignore them.
function mountHomeCards(draft) {
  const host = draft.session.host, note = draft.noteId && state.notes.find(item => item.id === draft.noteId);
  host.querySelectorAll('.media-card-group').forEach(group => group.remove());
  if (!note?.cuts.length) return;
  // The places saved with the note, taken to the text on the page, which may not be saved yet.
  const doc = draft.session.read(), body = pageDocument.text(doc);
  const placed = MediaLayoutDomain.follow(noteMediaPlacements(note), pageDocument.outline(note), pageDocument.outline({ editorDoc: doc }));
  let at = 0;
  host.querySelectorAll('.writing-line').forEach((line, index) => { line.dataset.lineIndex = at; at += pageDocument.blockText(doc[index]).split('\n').length; });
  mountMediaGroups(host, { ...note, body, cuts: note.cuts.map((cut, index) => ({ ...cut, ...placed[index] })) }, cut => cutCard(cut, { onTrash: () => refreshHomeCards(draft) }));
}
// After a card enters or leaves a note, without touching the text or the caret.
function refreshHomeCards(draft) {
  if (view !== 'home') return;
  if (homeDraftOnPage(draft)) mountHomeCards(draft);
  refreshHomePanels();
}
