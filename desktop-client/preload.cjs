'use strict';
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('musicServer', { get: () => ipcRenderer.invoke('server:get'), save: value => ipcRenderer.invoke('server:save', value) });
