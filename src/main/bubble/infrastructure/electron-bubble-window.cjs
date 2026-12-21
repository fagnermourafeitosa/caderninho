// The bubble window (spec 020): a frameless, transparent circle that floats above normal windows on every
// desktop and stays out of full-screen apps. It is created on first use and reused; it never takes the Dock.
const path = require('node:path');
const { BUBBLE_SIZE } = require('../domain/bubble-position.cjs');

const PAGE = path.join(__dirname, '..', '..', '..', 'renderer', 'bubble', 'bubble.html');
const PRELOAD = path.join(__dirname, '..', 'presentation', 'bubble-preload.cjs');

function electronBubbleWindow(BrowserWindow) {
  // `wanted` is the latest request; a hide() while the page still loads wins over the earlier show().
  let win = null, loaded = null, wanted = false;
  const live = () => (win && !win.isDestroyed() ? win : null);
  function create() {
    win = new BrowserWindow({
      width: BUBBLE_SIZE, height: BUBBLE_SIZE, show: false, frame: false, transparent: true, resizable: false,
      movable: false, minimizable: false, maximizable: false, fullscreenable: false, skipTaskbar: true,
      hasShadow: false, backgroundColor: '#00000000', title: 'Caderninho',
      webPreferences: { preload: PRELOAD, contextIsolation: true, sandbox: true, nodeIntegration: false },
    });
    win.setAlwaysOnTop(true, 'floating');
    win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: false });
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    win.webContents.on('will-navigate', event => event.preventDefault());
    win.webContents.session.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
    win.on('closed', () => { win = null; loaded = null; });
    loaded = win.loadFile(PAGE);
    return win;
  }
  return {
    async show({ x, y }) {
      wanted = true;
      const bubble = live() || create();
      bubble.setBounds({ x, y, width: BUBBLE_SIZE, height: BUBBLE_SIZE });
      await loaded;
      if (wanted && live() === bubble) bubble.showInactive();
    },
    hide() { wanted = false; live()?.hide(); },
    position() { const bubble = live(); if (!bubble) return null; const { x, y } = bubble.getBounds(); return { x, y }; },
    setPosition({ x, y }) { live()?.setBounds({ x, y, width: BUBBLE_SIZE, height: BUBBLE_SIZE }); },
    isVisible: () => Boolean(live()?.isVisible()),
    contents: () => live()?.webContents || null,
    close() { wanted = false; live()?.destroy(); },
  };
}

module.exports = { electronBubbleWindow };
