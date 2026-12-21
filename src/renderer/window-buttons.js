// Drawn window buttons (spec 021). The native traffic lights are hidden, because macOS plays its Dock animation
// before Electron hears the yellow button; these buttons look the same and send their action to main.
// Red closes, yellow collapses into the bubble (spec 020), green toggles the tall window.
const WINDOW_BUTTONS = [
  { action: 'close', label: 'Fechar', glyph: '<path d="M3.2 3.2l3.6 3.6M6.8 3.2L3.2 6.8"/>' },
  { action: 'collapse', label: 'Recolher na bolinha', glyph: '<path d="M2.6 5h4.8"/>' },
  { action: 'maximize', label: 'Aumentar janela', glyph: '<path d="M5 2.6v4.8M2.6 5h4.8"/>' },
];
const windowButtons = (() => {
  const group = document.createElement('div');
  group.className = 'window-buttons';
  // A manual popover lives in the top layer, placed against the viewport. A modal dialog makes everything outside
  // it inert, so while one is open the group moves inside it and is shown again on top; it returns to the body
  // when the dialog closes. The buttons thus keep working over modals, as the native ones did.
  group.popover = 'manual';
  group.innerHTML = WINDOW_BUTTONS.map(({ action, label, glyph }) => `<button type="button" tabindex="-1" data-window-action="${action}" aria-label="${label}" title="${label}"><svg viewBox="0 0 10 10" aria-hidden="true">${glyph}</svg></button>`).join('');
  group.addEventListener('click', event => {
    const button = event.target.closest('[data-window-action]');
    if (button) window.notebook.window(button.dataset.windowAction).catch(error => console.error(error));
  });
  document.body.append(group);
  const raise = () => {
    const host = [...document.querySelectorAll('dialog:modal')].at(-1) || document.body;
    if (group.matches(':popover-open')) group.hidePopover();
    if (group.parentElement !== host) host.append(group);
    group.showPopover();
  };
  raise();
  new MutationObserver(records => { if (records.some(record => record.target.tagName === 'DIALOG')) raise(); })
    .observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });
  const focus = active => group.classList.toggle('inactive', !active);
  window.addEventListener('blur', () => focus(false));
  window.addEventListener('focus', () => focus(true));
  focus(document.hasFocus());
  return group;
})();
// The page computes where the window buttons go (page-actions.js); the drawn group follows it.
function placeDrawnWindowButtons({ x, y }) {
  windowButtons.style.left = x + 'px';
  windowButtons.style.top = y + 'px';
}
