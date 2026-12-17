'use strict';
const {WebContentsView,ipcMain}=require('electron');
const path=require('node:path');
function createStartupScreen(window,actions){
 const view=new WebContentsView({webPreferences:{preload:path.join(__dirname,'startup-preload.cjs'),nodeIntegration:false,contextIsolation:true,sandbox:true}});
 let visible=false,status={failed:false,message:'正在连接音乐库…'},closed=false;
 function bounds(){if(!closed){const [width,height]=window.getContentSize();view.setBounds({x:0,y:0,width,height});}}
 function show(){if(closed)return;status={failed:false,message:'正在连接音乐库…'};if(!visible){window.contentView.addChildView(view);visible=true;}bounds();send();}
 function send(){if(!closed)view.webContents.send('startup:status',status);}
 function hide(){if(visible&&!closed){window.contentView.removeChildView(view);visible=false;}}
 function fail(message='连接比平时慢，你可以重试或检查音乐站地址。'){if(closed)return;status={failed:true,message};if(!visible){window.contentView.addChildView(view);visible=true;bounds();}send();}
 const listener=(event,action)=>{if(event.sender!==view.webContents||event.senderFrame!==view.webContents.mainFrame)return;const callback=actions[action];if(typeof callback==='function')callback();};
 ipcMain.on('startup:action',listener);
 view.webContents.on('did-finish-load',send);
 view.webContents.once('did-finish-load',()=>{if(!closed)window.show();});
 view.webContents.setWindowOpenHandler(()=>({action:'deny'}));
 view.webContents.loadFile(path.join(__dirname,'startup.html'));
 window.on('resize',bounds);
 window.on('closed',()=>{closed=true;ipcMain.removeListener('startup:action',listener);view.webContents.close();});
 show();
 return {show,hide,fail,progress:message=>{if(!closed){status={failed:false,message};send();}},isVisible:()=>visible};
}
module.exports={createStartupScreen};
