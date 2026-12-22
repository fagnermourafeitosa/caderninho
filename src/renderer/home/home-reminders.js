// Home: the reminders of the day (specs 022 and 023). Today they take one line, only when there is one, and the
// count of the others opens the whole list in place; a past day shows its record.
let homeRemindersOpen = false;
const closeHomeReminders = () => { homeRemindersOpen = false; };
function homeReminderRow(reminder, status) {
  const details = [status, reminder.notebook?.name].filter(Boolean).join(' · ');
  const time = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(new Date(reminder.due));
  return `<button type="button" class="home-row home-reminder" data-home-note="${escape(reminder.id)}" ${reminder.sourceActionId ? `data-source-go="${escape(reminder.sourceActionId)}"` : ''}><time>${time}</time><strong>${escape(reminder.title || 'Sem título')}</strong>${details ? `<small>${escape(details)}</small>` : ''}</button>`;
}
// The next open reminder, or how many rang when none is left. What is not on the page is always counted.
function todayReminderLine() {
  const { open, rung } = state.todayPage.reminders, rows = [...open.map(item => homeReminderRow(item, item.expired && 'Horário passou')), ...rung.map(item => homeReminderRow(item, 'Já tocou'))];
  if (!rows.length) return '';
  const others = open.length ? rows.length - 1 : rows.length, label = open.length ? `+ ${others}` : textFormat.plural(others, 'já tocou', 'já tocaram');
  const toggle = others ? `<button type="button" class="home-link" data-home-reminders aria-expanded="${homeRemindersOpen}" aria-label="${homeRemindersOpen ? 'Mostrar menos' : open.length ? textFormat.plural(others, 'outro lembrete', 'outros lembretes') : label}">${homeRemindersOpen ? 'Mostrar menos' : label}</button>` : '';
  return `<section class="home-reminder-line" data-strip="reminders" aria-label="Lembretes de hoje"><div>${(homeRemindersOpen ? rows : open.length ? rows.slice(0, 1) : []).join('')}</div>${toggle}</section>`;
}
function recordedReminders() {
  const { reminders } = state.daily.overview;
  return homeSection('reminders', 'Lembretes', '', reminders.length ? reminders.map(reminder => homeReminderRow(reminder, reminder.expired ? 'Horário passou' : reminder.fired && 'Já tocou')).join('') : '<p class="home-empty">Nenhum lembrete neste dia.</p>');
}
function renderHomeReminders() {
  const host = $('#home-reminders-strip');
  host.innerHTML = homeIsLive() ? todayReminderLine() : recordedReminders();
  bindHomePanels(host);
  const toggle = host.querySelector('[data-home-reminders]');
  if (toggle) toggle.onclick = () => { homeRemindersOpen = !homeRemindersOpen; renderHomeReminders(); host.querySelector('[data-home-reminders]').focus(); };
}
