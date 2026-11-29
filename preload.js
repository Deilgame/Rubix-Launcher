// RUBIX Launcher 1.3.2
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('rubix', {
  invoke: (channel, ...args) => ipcRenderer.invoke(channel, ...args),
  on: (channel, cb) => {
    const handler = (_e, ...args) => cb(...args);
    ipcRenderer.on(channel, handler);
    return () => ipcRenderer.removeListener(channel, handler);
  },
});
