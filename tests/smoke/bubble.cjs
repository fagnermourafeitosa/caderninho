// Window bubble smoke (spec 020): collapse through the menu, expand with a real click on the bubble page,
// drag and keep the position, the yellow button path, and no bubble left after the notebook closes.
// The smoke runs in the background, so window visibility is recorded instead of drawn on screen.
const { BrowserWindow, Menu, screen } = require('electron');
const { BUBBLE_SIZE, defaultBubblePosition } = require('../../src/main/bubble/domain/bubble-position.cjs');

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
async function until(check, label, timeout = 4000) {
  const start = Date.now();
  while (!(await check())) { if (Date.now() - start > timeout) throw new Error('Tempo esgotado: ' + label); await wait(25); }
}

// Records show/hide per window without putting anything on screen.
function recordVisibility() {
  const visible = new WeakMap(), proto = BrowserWindow.prototype;
  const original = { show: proto.show, showInactive: proto.showInactive, hide: proto.hide, isVisible: proto.isVisible, focus: proto.focus };
  proto.show = proto.showInactive = function () { visible.set(this, true); };
  proto.hide = function () { visible.set(this, false); };
  proto.isVisible = function () { return visible.get(this) === true; };
  proto.focus = function () {};
  return () => Object.assign(proto, original);
}

async function runBubbleSmoke({ win, store, setObservedDay, bubbleShell, bubbleWindow, configure }) {
  const restoreVisibility = recordVisibility();
  const run = script => win.webContents.executeJavaScript(script);
  const bubbleRun = script => bubbleWindow.contents().executeJavaScript(script);
  try {
    win.show();
    await run("(async () => { if (await action('view:select', { view: 'notes' })) { view = state.activeView; render(); } })()");
    if (await run('state.activeView') !== 'notes') throw new Error('Smoke da bolinha deve começar fora da home');

    // Janela > Minimizar (Cmd+M) collapses into the bubble at the default corner.
    const windowMenu = Menu.getApplicationMenu().items.find(item => item.label === 'Janela');
    const minimize = windowMenu.submenu.items.find(item => item.label === 'Minimizar');
    if (minimize.accelerator !== 'CommandOrControl+M') throw new Error('Minimizar sem Cmd+M: ' + minimize.accelerator);
    minimize.click();
    await until(() => bubbleShell.state() === 'bubble', 'recolher pela bolinha');
    const expected = defaultBubblePosition(screen.getDisplayMatching(win.getBounds()).workArea);
    await until(() => !win.isVisible() && bubbleWindow.isVisible(), 'esconder o caderno e mostrar a bolinha');
    if (JSON.stringify(bubbleWindow.position()) !== JSON.stringify(expected)) throw new Error('Bolinha fora do canto: ' + JSON.stringify(bubbleWindow.position()));
    const bubble = BrowserWindow.getAllWindows().find(item => item.webContents === bubbleWindow.contents());
    if (!bubble.isAlwaysOnTop() || bubble.getBounds().width !== BUBBLE_SIZE) throw new Error('Bolinha deve flutuar com 56 px');
    if (!await run("document.body.style.transform.includes('scale')")) throw new Error('Caderno não encolheu na direção da bolinha');

    // A real click on the bubble page expands on the home, with the cursor in the daily note.
    await until(() => bubbleRun("document.readyState === 'complete' && Boolean(document.getElementById('bubble'))"), 'página da bolinha');
    for (const type of ['mouseDown', 'mouseUp']) bubbleWindow.contents().sendInputEvent({ type, x: 28, y: 28, button: 'left', clickCount: 1 });
    await until(() => bubbleShell.state() === 'open', 'abrir pela bolinha');
    if (!win.isVisible() || bubbleWindow.isVisible()) throw new Error('Abrir deve mostrar o caderno e esconder a bolinha');
    await until(() => run("state.activeView === 'home' && Boolean(document.activeElement?.closest('.home-draft .home-editor')) && document.body.style.transform === ''"), 'nota do dia com o cursor');

    // Spec 022: collapsed on a past day, it still opens on today, with the cursor in the daily note.
    const clock = store.now, past = store.dayKey();
    store.now = () => clock() + 24 * 60 * 60 * 1000; setObservedDay(store.dayKey());
    await run(`(async () => { state = await window.notebook.action('day:select', { day: ${JSON.stringify(past)} }); view = 'home'; render(); })()`);
    if (await run('state.daily.day') !== past) throw new Error('Smoke da bolinha deve recolher num dia passado');
    bubbleShell.collapse();
    await until(() => bubbleShell.state() === 'bubble', 'recolher num dia passado');
    bubbleShell.expand();
    await until(() => bubbleShell.state() === 'open', 'abrir depois de um dia passado');
    await until(() => run("state.daily.day === state.daily.today && Boolean(document.activeElement?.closest('.home-draft .home-editor'))"), 'abrir a bolinha sempre em hoje');
    store.now = clock; setObservedDay(store.dayKey());
    await run("(async () => { state = await window.notebook.action('view:select', { view: 'home' }); view = 'home'; render(); })()");

    // A drag moves the bubble, saves where it landed, and the next collapse shows it there.
    let cursor = { x: expected.x + 28, y: expected.y + 28 };
    configure({ cursor: () => cursor });
    bubbleShell.collapse();
    await until(() => bubbleShell.state() === 'bubble', 'recolher de novo');
    await bubbleRun("window.bubble.pointer('start')");
    cursor = { x: cursor.x - 200, y: cursor.y - 150 };
    await bubbleRun("window.bubble.pointer('move')"); await bubbleRun("window.bubble.pointer('end')");
    const dragged = { x: expected.x - 200, y: expected.y - 150 };
    await until(() => JSON.stringify(bubbleWindow.position()) === JSON.stringify(dragged), 'arrastar a bolinha');
    if (bubbleShell.state() !== 'bubble') throw new Error('Arrastar não deve abrir o caderno');
    if (store.getSetting('bubble_position') !== JSON.stringify(dragged)) throw new Error('Posição da bolinha não foi salva: ' + store.getSetting('bubble_position'));
    bubbleShell.expand();
    await until(() => bubbleShell.state() === 'open', 'abrir depois de arrastar');
    bubbleShell.collapse();
    await until(() => bubbleShell.state() === 'bubble', 'recolher na posição salva');
    if (JSON.stringify(bubbleWindow.position()) !== JSON.stringify(dragged)) throw new Error('Bolinha não voltou à posição salva');
    bubbleShell.expand();
    await until(() => bubbleShell.state() === 'open', 'abrir antes do botão amarelo');

    // Spec 021: the drawn yellow button collapses straight into the bubble, with no Dock animation.
    await run("document.querySelector('.window-buttons [data-window-action=collapse]').click()");
    await until(() => bubbleShell.state() === 'bubble', 'botão amarelo desenhado vira a bolinha');
    if (win.isMinimized()) throw new Error('Botão amarelo desenhado não deve passar pelo Dock');
    bubbleShell.expand();
    await until(() => bubbleShell.state() === 'open', 'abrir depois do botão amarelo desenhado');

    // With a modal dialog open, a real click on the yellow button still collapses (the buttons stay above it).
    await run("document.querySelector('#cut-dialog').showModal()");
    const yellow = await run("(() => { const box = document.querySelector('.window-buttons [data-window-action=collapse]').getBoundingClientRect(); return { x: Math.round(box.left + box.width / 2), y: Math.round(box.top + box.height / 2) }; })()");
    for (const type of ['mouseDown', 'mouseUp']) win.webContents.sendInputEvent({ type, ...yellow, button: 'left', clickCount: 1 });
    await until(() => bubbleShell.state() === 'bubble', 'botão amarelo por cima do modal');
    bubbleShell.expand();
    await until(() => bubbleShell.state() === 'open', 'abrir depois do modal');
    await run("document.querySelector('#cut-dialog').close()");

    // A native minimize (no longer reachable from the buttons) still ends in the bubble.
    win.emit('minimize');
    if (bubbleShell.state() !== 'bubble' || win.isMinimized() || win.isVisible()) throw new Error('Botão amarelo deve terminar na bolinha');
    await until(() => bubbleWindow.isVisible(), 'bolinha depois do botão amarelo');

    // Closing the notebook leaves no bubble behind.
    win.destroy();
    await until(() => !bubbleWindow.contents(), 'fechar a bolinha junto com o caderno');
    console.log('BUBBLE_SMOKE_OK', JSON.stringify({ expected, dragged }));
  } finally { restoreVisibility(); }
}

module.exports = { runBubbleSmoke };
