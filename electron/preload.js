const { contextBridge, ipcRenderer } = require('electron')

// Expose safe APIs to the renderer process
contextBridge.exposeInMainWorld('electron', {
  // App info
  isElectron: true,
  platform: process.platform,

  // Window controls
  minimize: () => ipcRenderer.send('window:minimize'),
  maximize: () => ipcRenderer.send('window:maximize'),
  close: () => ipcRenderer.send('window:close'),

  // Event listeners for menu actions
  onNewPage: (callback) => {
    window.addEventListener('grandpa:new-page', callback)
    return () => window.removeEventListener('grandpa:new-page', callback)
  },
  onShowShortcuts: (callback) => {
    window.addEventListener('grandpa:shortcuts', callback)
    return () => window.removeEventListener('grandpa:shortcuts', callback)
  }
})

// Log when preload script is ready
console.log('Grandpa Knows preload script loaded')
