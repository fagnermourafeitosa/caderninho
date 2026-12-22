// Guardados (spec 023): every link, image and PDF saved in the active notebook, newest first, each with its note.
function savedNoteTitle(note) { return note.title.trim() || note.body.split('\n').map(line => line.trim()).find(Boolean) || 'Sem título'; }
function savedCard({ id, noteId }) {
  const note = state.notes.find(item => item.id === noteId), cut = note.cuts.find(item => item.id === id), item = document.createElement('article');
  item.className = 'saved-item'; item.dataset.savedCard = id;
  const card = cutCard(cut, { onTrash: refreshSaved }); card.style.width = '';
  item.append(card);
  item.insertAdjacentHTML('beforeend', `<p class="saved-origin"><time datetime="${escape(cut.created)}" title="${escape(formatDateTime(cut.created))}">${listDate(cut.created)}</time><button type="button" class="home-link" data-saved-note title="Abrir a nota">${escape(savedNoteTitle(note))}</button></p>`);
  const open = async () => { if (await action('note:select', { id: noteId })) { view = state.activeView; render(); } };
  item.querySelector('[data-saved-note]').onclick = open;
  if (cut.kind === 'image') {
    const button = document.createElement('button'); button.type = 'button'; button.className = 'cut-open'; button.title = 'Abrir a nota'; button.setAttribute('aria-label', `Abrir a nota da imagem ${cut.title}`);
    button.append(...card.querySelector('.cut-preview').childNodes); button.onclick = open; card.querySelector('.cut-preview').append(button);
  }
  return item;
}
function renderSaved() {
  const cards = state.savedCards;
  $('#page-content').innerHTML = `<div class="view-toolbar"><span class="toolbar-left"><button id="back-home" class="toolbar-back" aria-label="Página do dia" title="Página do dia">${icon('chevron')}</button></span><span class="toolbar-right"><button id="new-note" class="add-note toolbar-action toolbar-primary" title="Nova nota" aria-label="Nova nota">${icon('add')}<span class="toolbar-action-label">Nova nota</span></button></span></div><div class="saved-heading"><h1>Guardados</h1><span class="subtle">${textFormat.plural(cards.length, 'cartão', 'cartões')}</span></div><div class="saved-grid" id="saved-grid"></div>`;
  $('#new-note').onclick = createNote;
  $('#back-home').onclick = async () => { if (await action('view:select', { view: 'home' })) { view = state.activeView; render(); } };
  if (cards.length) $('#saved-grid').append(...cards.map(savedCard));
  else $('#saved-grid').outerHTML = empty('Nada guardado neste caderno.', 'Cole um link, uma imagem ou um PDF na página do dia ou em uma nota.');
}
// After a card goes to the trash: the same scroll, and the focus on the card that took its place.
function refreshSaved() {
  if (view !== 'saved') return;
  const grid = $('#saved-grid'), scroll = grid.scrollTop, index = [...grid.children].findIndex(item => item.contains(document.activeElement));
  renderSaved();
  const items = $('#saved-grid')?.children; if (!items) return;
  $('#saved-grid').scrollTop = scroll; items[Math.min(Math.max(index, 0), items.length - 1)].querySelector('.cut-remove').focus({ preventScroll: true });
}
