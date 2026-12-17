const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('startup',Object.freeze({action:action=>{if(['retry','server','minimize','close'].includes(action))ipcRenderer.send('startup:action',action);},onStatus:callback=>ipcRenderer.on('startup:status',(_,state)=>callback(state))}));
