// The notebook side of the window bubble (spec 020). Main hides and shows the window; this page plays the
// animation, shrinking into the bubble and growing back from it, and reports the end of each step. The window
// is transparent and has no shadow, so the scaled page reads as the window itself.
(() => {
  const DURATION = 200, COLLAPSED = 'scale(0.06)';
  let origin = { x: 0, y: 0 }, turn = 0, daily = false;
  const body = () => document.body;
  function pose(collapsed, animate) {
    const style = body().style;
    style.transformOrigin = `${origin.x}px ${origin.y}px`;
    style.transition = animate ? `transform ${DURATION}ms ease-in-out, opacity ${DURATION}ms ease-in-out` : 'none';
    style.transform = collapsed ? COLLAPSED : 'none';
    style.opacity = collapsed ? '0' : '1';
  }
  const clear = () => { const style = body().style; style.transform = style.transformOrigin = style.transition = style.opacity = ''; placeWindowButtons(); };
  // Each message starts a new turn; a callback from an older turn does nothing.
  const later = (current, ms, callback) => setTimeout(() => { if (current === turn) callback(); }, ms);
  // Always today (spec 022): selecting the home view also leaves a past day. Already there, nothing is redrawn.
  async function landOnDailyNote() {
    cancelTurn();
    if ((state.activeView !== 'home' || !homeIsLive()) && await action('view:select', { view: 'home' })) { view = state.activeView; render(); }
  }
  const focusDailyNote = () => { if (daily && view === 'home') todayDraft()?.session.focus(); };

  window.notebook.onBubble(async message => {
    const current = ++turn;
    if (message.origin) origin = message.origin;
    if (message.phase === 'collapse') {
      pose(false, false);
      later(current, 16, () => { pose(true, true); later(current, DURATION + 20, () => window.notebook.bubbleAnimated('collapsed')); });
    } else if (message.phase === 'expand-prepare') {
      // The window is still hidden: no animation frame runs here, so the reply is sent right away.
      pose(true, false);
      daily = Boolean(message.daily);
      if (daily) await landOnDailyNote();
      if (current === turn) window.notebook.bubbleAnimated('prepared');
    } else if (message.phase === 'expand-play') {
      later(current, 16, () => {
        pose(false, true);
        later(current, DURATION + 20, () => { clear(); focusDailyNote(); window.notebook.bubbleAnimated('expanded'); });
      });
    }
  });
})();
