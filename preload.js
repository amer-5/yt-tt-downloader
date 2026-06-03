const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  checkDeps: () => ipcRenderer.invoke('check-deps'),
  installDeps: (opts) => ipcRenderer.invoke('install-deps', opts),
  download: (opts) => ipcRenderer.invoke('download', opts),
  selectOutputDir: () => ipcRenderer.invoke('select-output-dir'),
  getDefaultDir: () => ipcRenderer.invoke('get-default-dir'),
  getHomeDir: () => ipcRenderer.invoke('get-home-dir'),
  openFolder: (dir) => ipcRenderer.send('open-folder', dir),
  onInstallProgress: (cb) => ipcRenderer.on('install-progress', (_, d) => cb(d)),
  onProgress: (cb) => ipcRenderer.on('download-progress', (_, d) => cb(d)),
  removeAllListeners: (ch) => ipcRenderer.removeAllListeners(ch),
});
