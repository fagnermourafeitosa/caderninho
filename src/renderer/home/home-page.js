// Home page (specs 022 and 023): one sheet with today's note, the previous days and the recent pages, the next
// reminder in one line above it and the kanban below. A past day shows its own note and the record of that day.
// A plain section: a small heading, an optional link beside it and its rows. Only the kanban folds.
function homeSection(strip, heading, meta, body, extra = '') {
  return `<section class="home-section ${extra}" data-strip="${strip}"><div class="home-heading"><h2>${heading}</h2>${meta}</div>${body}</section>`;
}
let homeOpened = false;
const homeIsLive = () => state.daily.day === state.daily.today;
function bindHomePanels(root = document) {
  root.querySelectorAll('[data-home-note]').forEach(button => button.onclick = async () => {
    if(button.dataset.sourceGo){await openSourceOrigin(button.dataset.sourceGo);return;}
    const note = state.notes.find(note => note.id === button.dataset.homeNote && !note.trashed);
    if (!note) { toast('Esta página foi removida. O resumo do dia continua guardado aqui.'); return; }
    if (await action('note:select', { id: note.id })) { view = state.activeView; render(); }
  });
  root.querySelectorAll('[data-home-view]').forEach(button => button.onclick = async () => { if (await action('view:select', { view: button.dataset.homeView })) { view = state.activeView; render(); } });
}
// Alerts, saved cards and changes that arrive from outside redraw only these rows, never an editor.
function refreshHomePanels() {
  if (view !== 'home' || !$('#home-reminders-strip')) return;
  renderHomeReminders();
  $('#home-notes-strip').innerHTML = homeRecentNotesSection(); bindHomePanels($('#home-notes-strip'));
  const collection = document.querySelector('[data-home-view="saved"]'); if (collection) collection.hidden = !state.savedCards.length;
}
function dayLabel(day, long = false) {
  return new Intl.DateTimeFormat('pt-BR', long ? { weekday: 'long', day: 'numeric', month: 'long' } : { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(day + 'T12:00:00'));
}
// The date is the page heading; the native day menu lies over it, so a click or the keyboard opens it.
function homeDateLine(daily, index) {
  const options = daily.days.map(day => `<option value="${day}" ${day === daily.day ? 'selected' : ''}>${day === daily.today ? 'Hoje · ' : ''}${dayLabel(day)}</option>`).join('');
  const live = homeIsLive(), arrow = (id, label, disabled) => `<button type="button" id="${id}" aria-label="${label}" title="${label}" ${disabled ? 'disabled' : ''}>${icon('chevron')}</button>`;
  return `<div class="home-date-line"><div class="home-date"><h1 class="daily-date">${escape(textFormat.sentenceCase(dayLabel(daily.day, true)))}</h1><select id="daily-select" aria-label="Escolher outro dia" title="Escolher outro dia">${options}</select></div><div class="home-days">${arrow('daily-prev', 'Dia anterior', index >= daily.days.length - 1)}<button type="button" id="daily-today" ${live ? 'disabled' : ''}>Hoje</button>${arrow('daily-next', 'Dia seguinte', index <= 0)}</div></div>`;
}
function renderHome() {
  const daily = state.daily, live = homeIsLive(), index = daily.days.indexOf(daily.day);
  const toolbar = `<div class="view-toolbar"><span class="toolbar-left"></span><span class="toolbar-right"><button id="new-note" class="add-note toolbar-action toolbar-primary" title="Nova nota" aria-label="Nova nota">${icon('add')}<span class="toolbar-action-label">Nova nota</span></button></span></div>`;
  const overview = `<div id="daily-overview" class="daily-overview"><div id="home-reminders-strip"></div><div class="home-sheet"><div id="home-draft-strip"></div><div id="home-days-strip"></div><div id="home-notes-strip"></div></div>${live ? '<div id="home-pipeline-strip"></div>' : ''}</div>`;
  disposeMediaLayout(); releaseHomeDrafts();
  $('#page-content').innerHTML = toolbar + homeDateLine(daily, index) + overview;
  $('#new-note').onclick = createNote;
  const select = async day => { if (await action('day:select', { day })) renderHome(); };
  $('#daily-select').onchange = event => select(event.target.value);
  $('#daily-prev').onclick = () => select(daily.days[index + 1]); $('#daily-next').onclick = () => select(daily.days[index - 1]);
  $('#daily-today').onclick = () => select(daily.today);
  closeHomeReminders(); renderHomeNote(); renderHomeDays(); renderHomePipeline(); bindHomePanels($('#home-draft-strip')); refreshHomePanels(); updateTemporalLabels();
  // The cursor starts in today's note when the app opens.
  if (!homeOpened && live) todayDraft().session.focus();
  homeOpened = true;
}
// Spec 017: past days close only after the pending texts are saved, so a note is never swept mid-save. While a text
// cannot be saved the page stays as it is. The cursor goes back to the text, which is now a previous day (spec 023).
window.notebook.onDayUpdated(async next => {
  await flushHomeDraft();
  if (homeDraftPending()) return;
  try { state = (await window.notebook.dailyDraftClosePastDays()).state; }
  catch (error) { state = next; homeError(error); }
  if (view !== 'home') return;
  const caret = homeCaret(); renderHome(); restoreHomeCaret(caret);
});
