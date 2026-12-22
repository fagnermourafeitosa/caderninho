// Home: the recent pages (spec 022). Today they come selected from the main process; a past day shows its record.
const shortDay = value => new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit' }).format(new Date(value));
const recordedPages = () => state.daily.overview.recentNotes.slice(0, 3).map(note => ({ id: note.id, title: note.title || note.body.trim() || 'Sem título', updated: note.updated }));
function homeRecentNotesSection() {
  const live = homeIsLive(), pages = live ? state.todayPage.recent : recordedPages();
  if (!pages.length) return '';
  const rows = pages.map(page => `<button type="button" class="home-row home-recent" data-home-note="${escape(page.id)}"><strong>${page.type === 'boards' ? icon('boards') : ''}<span>${escape(page.title)}</span></strong><time datetime="${escape(page.updated)}" title="${escape(formatDateTime(page.updated))}">${shortDay(page.updated)}</time></button>`).join('');
  return homeSection('notes', 'Recentes', live ? '<button type="button" class="home-link" data-home-view="notes">Ver todas</button>' : '', rows, 'home-recents');
}
