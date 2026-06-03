const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  download: (opts) => ipcRenderer.invoke('download', opts),
  selectOutputDir: () => ipcRenderer.invoke('select-output-dir'),
  getDefaultDir: () => ipcRenderer.invoke('get-default-dir'),
  checkDeps: () => ipcRenderer.invoke('check-deps'),
  openFolder: (dir) => ipcRenderer.send('open-folder', dir),
  onProgress: (cb) => {
    ipcRenderer.on('download-progress', (_, data) => cb(data));
  },
  removeProgressListener: () => {
    ipcRenderer.removeAllListeners('download-progress');
  },
});
