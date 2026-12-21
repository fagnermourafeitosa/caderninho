// The bubble page sees one call: report a pointer phase. Main reads the cursor and decides click or drag.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('bubble', { pointer: phase => ipcRenderer.send('bubble:pointer', phase) });
