// Home: links, images and PDFs pasted or dropped on a day become cards of its note (spec 023).
// A paste is never lost: when the card cannot be created, the address goes to the text.
async function importHomeMedia(draft, { files = [], url = null, line = null }) {
  try { files.forEach(checkMediaFile); } catch (error) { homeError(error); return; }
  if (!files.length && !url) return;
  // The text is captured now, with the ids of its blocks: the card belongs to this draft and to this paragraph.
  draft.doc = draft.session.read(); draft.busy++;
  const block = (line || [...draft.session.host.querySelectorAll('.writing-line')].at(-1)).dataset.blockId;
  await queueHomeDraft(draft, async () => {
    let created = false;
    try {
      if (await writeHomeDraft(draft)) created = await enqueueNoteMutation(async () => {
        try { await sendMedia(files, url, draft.noteId, { kind: 'block', anchor: savedLine(draft.noteId, block), side: 'right' }); return true; }
        catch (error) { homeError(error); return false; }
      }, draft.noteId);
      if (!created && url) keepAddress(draft, block, url);
    } finally { draft.busy--; }
  });
  saved(); refreshHomeCards(draft);
}
// The first line of a block in the saved text.
function savedLine(noteId, block) {
  let line = 0;
  for (const item of pageDocument.outline(state.notes.find(note => note.id === noteId))) { if (item.id === block) return line; line += item.text.split('\n').length; }
  return 0;
}
function withAddress(doc, id, url) {
  const at = doc.findIndex(block => block.id === id), block = doc[at];
  if (!block?.runs || ['code', 'divider'].includes(block.type)) return doc.toSpliced(at < 0 ? doc.length : at + 1, 0, { id: pageDocument.id(), type: 'paragraph', runs: pageDocument.plainRuns(url) });
  const gap = /\S$/.test(pageDocument.runText(block.runs)) ? ' ' : '';
  return doc.with(at, { ...block, runs: [...block.runs, ...pageDocument.plainRuns(gap + url)] });
}
function keepAddress(draft, block, url) {
  if (!homeDraftOnPage(draft)) { draft.doc = withAddress(draft.doc || draft.base, block, url); saveHomeDraft(draft); return; }
  const { session } = draft, focused = session.host.contains(document.activeElement);
  session.render(withAddress(session.read(), block, url)); session.changed();
  if (!focused) return;
  const line = [...session.host.querySelectorAll('.writing-line')].find(item => item.dataset.blockId === block);
  if (line) putCaret(editableText(line), editableText(line).textContent.length);
}
// Cmd+V without a focused field goes to a blank paragraph at the end of today's note, where the cursor stays.
document.addEventListener('paste', event => {
  if (event.defaultPrevented || view !== 'home' || !homeIsLive() || document.querySelector('dialog[open]')) return;
  if (document.activeElement?.closest('input,textarea,[contenteditable="true"]')) return;
  const draft = todayDraft(), files = [...event.clipboardData.files], text = event.clipboardData.getData('text/plain'), url = files.length ? null : cutUrl(text);
  if (!draft || (!files.length && !text)) return;
  event.preventDefault();
  const { host } = draft.session; let line = [...host.querySelectorAll('.writing-line')].at(-1);
  if ((line.dataset.blockType || 'paragraph') !== 'paragraph' || readWritingLine(line).trim()) {
    line.after(renderDocumentBlock(emptyParagraph(), 0)); line = [...host.querySelectorAll('.writing-line')].at(-1); draft.session.changed();
  }
  putCaret(editableText(line));
  if (files.length || url) importHomeMedia(draft, { files, url, line }); else pasteWritingText(text);
});
// Cmd+click opens an address that is plain text; formatted links already open this way.
const ADDRESS = /https?:\/\/[^\s<>"'“”]+/g;
document.addEventListener('click', event => {
  if (!(event.metaKey || event.ctrlKey) || event.target.closest('a')) return;
  const span = event.target.closest('.home-editor .line-text'), point = span && document.caretRangeFromPoint(event.clientX, event.clientY);
  if (!point || !span.contains(point.startContainer)) return;
  const before = document.createRange(); before.selectNodeContents(span); before.setEnd(point.startContainer, point.startOffset);
  const at = before.toString().length;
  const found = [...span.textContent.matchAll(ADDRESS)].find(match => at >= match.index && at <= match.index + match[0].length);
  const url = found && cutUrl(found[0].replace(/[.,;:!?)\]}]+$/, ''));
  if (url) { event.preventDefault(); window.notebook.openLink(url).catch(homeError); }
});
