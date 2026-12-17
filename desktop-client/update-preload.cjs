const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('tingyuUpdate',Object.freeze({action:action=>{if(['update','check','later'].includes(action))ipcRenderer.send('update:action',action);},onStatus:callback=>ipcRenderer.on('update:status',(_,status)=>callback(status))}));
