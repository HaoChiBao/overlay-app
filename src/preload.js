// src/preload.js
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // Instant resize (main will recenter top-center every time)
  resizeWindow: ({ width, height } = {}) =>
    ipcRenderer.invoke('toggle-window-size', { width, height }),

  toggleWindowSize: () =>
    ipcRenderer.invoke('toggle-window-size', {})
});
