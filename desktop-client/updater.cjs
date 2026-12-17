'use strict';
const {BrowserWindow,ipcMain,app}=require('electron');
const {attachWindowCorners}=require('./window-corners.cjs');
const {autoUpdater}=require('electron-updater');
const path=require('node:path');
const {SignedReleaseProvider}=require('./update-provider.cjs');
function createUpdater(mainWindow,beforeInstall){
 let updateWindow,checkTimer,pollTimer,checking=false,downloading=false,installing=false;
 let status={phase:'idle',currentVersion:app.getVersion(),version:'',notes:'',percent:0,transferred:0,total:0,message:'',theme:'dark'};
 autoUpdater.autoDownload=false;autoUpdater.autoInstallOnAppQuit=false;autoUpdater.allowDowngrade=false;
 autoUpdater.disableDifferentialDownload=true;autoUpdater.disableWebInstaller=true;
 autoUpdater.installDirectory=path.dirname(app.getPath('exe'));
 autoUpdater.setFeedURL({provider:'custom',updateProvider:SignedReleaseProvider});
 autoUpdater.logger=null;
 function send(patch){status={...status,...patch};if(updateWindow&&!updateWindow.isDestroyed())updateWindow.webContents.send('update:status',status);}
 function open(){
  if(updateWindow&&!updateWindow.isDestroyed()){updateWindow.show();updateWindow.focus();return;}
  updateWindow=new BrowserWindow({width:480,height:410,show:false,frame:false,roundedCorners:true,maximizable:false,minimizable:false,backgroundColor:'#1a1b23',resizable:false,parent:mainWindow,title:'听屿 · 软件更新',autoHideMenuBar:true,icon:path.join(__dirname,'icon.ico'),webPreferences:{preload:path.join(__dirname,'update-preload.cjs'),nodeIntegration:false,contextIsolation:true,sandbox:true}});
  attachWindowCorners(updateWindow);
  updateWindow.setMenu(null);updateWindow.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  updateWindow.webContents.on('did-finish-load',async()=>{let theme='dark';try{theme=await mainWindow.webContents.executeJavaScript("(() => {if(document.documentElement.classList.contains('dark'))return 'dark';const rgb=getComputedStyle(document.body).backgroundColor.match(/\\d+/g);return rgb&&Number(rgb[0])+Number(rgb[1])+Number(rgb[2])>500?'light':'dark';})()");}catch{}send({theme});if(updateWindow&&!updateWindow.isDestroyed())updateWindow.show();});updateWindow.loadFile(path.join(__dirname,'update.html'));
  updateWindow.on('closed',()=>updateWindow=null);
 }
 function error(error){
  installing=false;beforeInstall(false);
  const reason=String(error?.message||'');
  const message=reason.includes('签名')?'更新签名校验失败，已停止安装。':reason.includes('sha512')||reason.includes('checksum')?'安装包校验失败，请重新下载。':'暂时无法完成更新，请检查网络后重试。';
  send({phase:'error',message});
 }
 async function check(manual=false){
  if(manual)open();
  if(checking||downloading||installing)return;
  if(status.phase==='available'||status.phase==='downloaded'){if(manual)send({});return;}
  if(process.env.PORTABLE_EXECUTABLE_FILE){send({phase:'unsupported',message:'便携版请下载新的安装版；安装版支持应用内自动更新。'});return;}
  if(!app.isPackaged){send({phase:'unsupported',message:'开发模式不检查发行更新。'});return;}
  checking=true;send({phase:'checking',message:'正在检查新版本…'});
  try{await autoUpdater.checkForUpdates();}catch(e){error(e);}finally{checking=false;}
 }
 async function download(){
  if(downloading||installing)return;
  if(status.phase==='downloaded'){install();return;}
  if(!['available','error'].includes(status.phase)||!autoUpdater.updateInfoAndProvider)return;
  downloading=true;send({phase:'downloading',message:'正在下载更新…',percent:0});
  try{await autoUpdater.downloadUpdate();}catch(e){error(e);}finally{downloading=false;}
 }
 function install(){
  if(installing||status.phase!=='downloaded')return;
  installing=true;send({phase:'installing',message:'校验完成，正在安装，稍后自动重新打开听屿…'});
  beforeInstall();
  try{autoUpdater.quitAndInstall(true,true);}catch(e){error(e);}
 }
 autoUpdater.on('update-available',info=>{send({phase:'available',version:info.version,notes:typeof info.releaseNotes==='string'?info.releaseNotes:'',total:info.files?.[0]?.size||0,message:'发现新版本'});open();});
 autoUpdater.on('update-not-available',()=>send({phase:'current',message:'当前已是最新版本'}));
 autoUpdater.on('download-progress',p=>send({phase:'downloading',percent:Math.max(0,Math.min(100,p.percent)),transferred:p.transferred,total:p.total,message:'正在下载更新…'}));
 autoUpdater.on('update-downloaded',()=>{send({phase:'downloaded',percent:100,message:'下载校验完成，即将安装并重新打开听屿…'});install();});
 autoUpdater.on('error',error);
 const listener=(event,action)=>{
  if(event.sender!==updateWindow?.webContents||event.senderFrame!==updateWindow.webContents.mainFrame)return;
  if(action==='update')void download();else if(action==='check')void check(true);else if(action==='later')updateWindow?.close();
 };
 ipcMain.on('update:action',listener);
 const start=()=>{checkTimer=setTimeout(()=>{void check();},8000);pollTimer=setInterval(()=>{void check();},6*60*60*1000);};
 const dispose=()=>{clearTimeout(checkTimer);clearInterval(pollTimer);ipcMain.removeListener('update:action',listener);};
 app.once('before-quit',dispose);
 return {check:()=>check(true),start,dispose};
}
module.exports={createUpdater};
