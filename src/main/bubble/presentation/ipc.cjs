// Bubble IPC (spec 020). The bubble page reports pointer phases; main reads the cursor itself, as the notebook's
// own window move does. The notebook reports the end of each animation step. Anything else is dropped.
const POINTER_PHASES = new Set(['start', 'move', 'end']);
const ANIMATION_REPLIES = new Set(['collapsed', 'prepared', 'expanded']);

function registerBubble(ipcMain, { bubbleContents, notebookContents, shell }) {
  ipcMain.on('bubble:pointer', (event, phase) => {
    if (event.sender !== bubbleContents() || !POINTER_PHASES.has(phase)) return;
    shell.pointer(phase);
  });
  ipcMain.on('notebook:bubble-animated', (event, kind) => {
    if (event.sender !== notebookContents() || !ANIMATION_REPLIES.has(kind)) return;
    shell.animated(kind);
  });
}

module.exports = { registerBubble, POINTER_PHASES, ANIMATION_REPLIES };
