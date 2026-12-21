// Electron adapters for the bubble shell (spec 020): the notebook window and the screen.
const NO_BOUNDS = Object.freeze({ x: 0, y: 0, width: 0, height: 0 });

// The notebook port tolerates a window that is gone, so a late timer never throws.
function electronNotebookPort(getWindow) {
  const live = () => { const win = getWindow(); return win && !win.isDestroyed() ? win : null; };
  const port = {
    getBounds: () => live()?.getBounds() || NO_BOUNDS,
    hide: () => live()?.hide(),
    show: () => live()?.show(),
    focus: () => live()?.focus(),
    restore: () => live()?.restore(),
    setOpacity: value => live()?.setOpacity(value),
    send: (channel, payload) => live()?.webContents.send(channel, payload),
  };
  return () => port;
}

function electronScreenPort(screen, cursor) {
  return {
    workAreas: () => screen.getAllDisplays().map(display => display.workArea),
    workAreaOf: bounds => screen.getDisplayMatching(bounds).workArea,
    cursor,
  };
}

module.exports = { electronNotebookPort, electronScreenPort };
