const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,
  openBar: (company, jobDesc) => ipcRenderer.send('open-bar', { company, jobDesc }),
  closeBar: () => ipcRenderer.send('close-bar'),
  resizeBar: (width, height) => ipcRenderer.send('resize-bar', { width, height }),
})
