const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  getConfig: () => ipcRenderer.invoke('get-config'),
  saveConfig: (config) => ipcRenderer.invoke('save-config', config),
  getMonthData: (month) => ipcRenderer.invoke('get-month-data', month),
  saveMonthData: (month, data) => ipcRenderer.invoke('save-month-data', month, data),
  deleteMonthData: (month) => ipcRenderer.invoke('delete-month-data', month),
  getAllMonths: () => ipcRenderer.invoke('get-all-months'),
  getDataPath: () => ipcRenderer.invoke('get-data-path'),
});
