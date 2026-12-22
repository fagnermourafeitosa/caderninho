// Home: the sheet as one page of days (spec 023). Today's note first, then the previous days that have something,
// each with its own editor. Long days are cut until the user opens them; a page drawn again closes them.
const HOME_DAYS = 3, HOME_DAYS_MORE = 5, HOME_DAY_HEIGHT = 320;
const homeDayObserver = new ResizeObserver(entries => entries.forEach(entry => cutHomeDay(entry.target.closest('.home-written'))));
function homeDayTitle(day, noteId) {
  const yesterday = new Date(state.daily.today + 'T12:00:00'); yesterday.setDate(yesterday.getDate() - 1);
  const year = day.slice(0, 4) === state.daily.today.slice(0, 4) ? '' : ' de ' + day.slice(0, 4);
  const date = day === calendarDateKey(yesterday) ? 'Ontem' : textFormat.sentenceCase(dayLabel(day, true)) + year;
  const title = state.notes.find(note => note.id === noteId)?.title.trim();
  return escape(title ? `${date} · ${title}` : date);
}
function homeDaySection({ strip, heading, day, noteId, extra = '' }) {
  const collection = strip === 'draft' && homeIsLive() ? '<button type="button" class="home-link" data-home-view="saved" hidden>Ver todos os guardados</button>' : '';
  const open = `<button type="button" class="home-link" data-home-draft-open ${noteId ? '' : 'disabled'}>Ir para nota →</button>`;
  const template = document.createElement('template');
  template.innerHTML = homeSection(strip, heading, `<span class="home-links">${collection}${open}</span>`, '<div class="home-day-body" tabindex="-1"><div class="home-editor"></div></div>', 'home-written ' + extra);
  const section = template.content.firstElementChild; section.dataset.day = day;
  return section;
}
// Today's note, or the note of the past day chosen in the date menu, in full.
function renderHomeNote() {
  const host = $('#home-draft-strip'), live = homeIsLive(), day = state.daily.day;
  const noteId = live ? state.dailyDraft.noteId : state.dailyDraft.days.find(item => item.day === day)?.noteId;
  host.replaceChildren(); if (!live && !noteId) return;
  host.append(homeDaySection({ strip: 'draft', heading: 'Nota do dia', day, noteId, extra: live ? 'home-draft' : '' }));
  mountHomeDraft(host.firstElementChild, { day, noteId, label: 'Nota do dia', placeholder: live ? 'Escreva ou cole um link' : '' });
}
function renderHomeDays() {
  homeDayObserver.disconnect(); $('#home-days-strip').replaceChildren();
  if (homeIsLive()) addHomeDays(HOME_DAYS);
}
// Older days are added below, without drawing the ones already on the page again.
function addHomeDays(count) {
  const host = $('#home-days-strip'), last = [...host.querySelectorAll('.home-written')].at(-1)?.dataset.day || state.daily.today;
  const days = state.dailyDraft.days.filter(item => item.day < last);
  host.querySelector('[data-home-older]')?.remove();
  for (const { day, noteId } of days.slice(0, count)) {
    const heading = homeDayTitle(day, noteId), section = homeDaySection({ strip: 'day', heading, day, noteId });
    section.insertAdjacentHTML('beforeend', '<button type="button" class="home-link" data-home-all hidden>Mostrar tudo</button>');
    host.append(section);
    const body = section.querySelector('.home-day-body');
    body.classList.add('is-closed'); body.addEventListener('focusin', event => { if (event.target !== body) openHomeDay(section); });
    section.querySelector('[data-home-all]').onclick = () => { openHomeDay(section); body.focus({ preventScroll: true }); };
    mountHomeDraft(section, { day, noteId, label: 'Nota de ' + dayLabel(day, true) });
    homeDayObserver.observe(section.querySelector('.home-editor'));
  }
  if (days.length <= count) return;
  host.insertAdjacentHTML('beforeend', '<button type="button" class="home-link" data-home-older>Ver dias anteriores</button>');
  host.querySelector('[data-home-older]').onclick = () => {
    const shown = host.querySelectorAll('.home-written').length; addHomeDays(HOME_DAYS_MORE);
    host.querySelectorAll('.home-written')[shown]?.querySelector('[data-home-draft-open]').focus();
  };
}
// The text and its cards are measured whenever they grow, so an image that arrives later also counts.
function cutHomeDay(section) {
  const body = section?.querySelector('.home-day-body'); if (!body?.classList.contains('is-closed')) return;
  const long = section.querySelector('.home-editor').offsetHeight > HOME_DAY_HEIGHT;
  body.classList.toggle('is-long', long); section.querySelector('[data-home-all]').hidden = !long;
}
function openHomeDay(section) {
  section.querySelector('.home-day-body').classList.remove('is-closed', 'is-long'); section.querySelector('[data-home-all]').hidden = true;
}
