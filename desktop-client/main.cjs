'use strict';
const {app,BrowserWindow,Menu,Tray,nativeImage,ipcMain,shell,dialog}=require('electron');
const fs=require('node:fs'),path=require('node:path');
const {createTaskbarControls}=require('./taskbar.cjs');
const {taskbarMessages}=require('./windows-messages.cjs');
const {attachWindowCorners}=require('./window-corners.cjs');
const {createStartupScreen}=require('./startup.cjs');
const {watchStartup}=require('./startup-monitor.cjs');
const {createUpdater}=require('./updater.cjs');
const DEFAULT_SERVER='https://your-server.example/alger/';
const previousProfile=['Alger Music Private','alger-private-desktop'].map(name=>path.join(app.getPath('appData'),name)).find(folder=>fs.existsSync(path.join(folder,'server.json')));
if(process.env.ALGER_TEST_PROFILE)app.setPath('userData',process.env.ALGER_TEST_PROFILE);
else if(previousProfile)app.setPath('userData',previousProfile);
app.setName('听屿');
if(process.platform==='win32')app.setAppUserModelId('local.alger.private');
let mainWindow,settingsWindow,tray,taskbar,startup,startupMonitor,updater,quitting=false;
const configFile=()=>path.join(app.getPath('userData'),'server.json');
function normalizeServer(value){const u=new URL(String(value).trim());if(u.protocol!=='https:'||u.username||u.password)throw new Error('请输入 HTTPS 音乐站地址');u.search='';u.hash='';if(u.pathname==='/')u.pathname='/alger/';if(!u.pathname.endsWith('/'))u.pathname+='/';return u.href;}
function readServer(){try{return normalizeServer(JSON.parse(fs.readFileSync(configFile(),'utf8')).server);}catch{return DEFAULT_SERVER;}}
function trusted(event){if(event.sender!==mainWindow?.webContents||event.senderFrame!==mainWindow.webContents.mainFrame)throw new Error('无效请求');if(new URL(event.senderFrame.url).origin!==new URL(readServer()).origin)throw new Error('无效来源');}
function state(){return {maximized:mainWindow?.isMaximized()||false};}
function emitState(){mainWindow?.webContents.send('desktop:state-change',state());}
function openSettings(){if(settingsWindow){settingsWindow.show();return settingsWindow.focus();}settingsWindow=new BrowserWindow({width:620,height:390,resizable:false,parent:mainWindow,title:'听屿 · 音乐站地址',autoHideMenuBar:true,icon:path.join(__dirname,'icon.ico'),webPreferences:{preload:path.join(__dirname,'preload.cjs'),nodeIntegration:false,contextIsolation:true,sandbox:true}});settingsWindow.setMenu(null);settingsWindow.loadFile('settings.html');settingsWindow.webContents.setWindowOpenHandler(()=>({action:'deny'}));settingsWindow.on('closed',()=>settingsWindow=null);}
function playerAction(action){if(!mainWindow||new URL(mainWindow.webContents.getURL()||readServer()).origin!==new URL(readServer()).origin)return;const scripts={toggle:"document.querySelector('.music-buttons-play, .mini-control-btn.play')?.click()",previous:"document.querySelector('.music-buttons-prev')?.click()",next:"document.querySelector('.music-buttons-next')?.click()"};if(scripts[action])mainWindow.webContents.executeJavaScript(scripts[action]).catch(()=>{});}
function act(action){switch(action){case 'minimize':mainWindow.minimize();break;case 'maximize':mainWindow.isMaximized()?mainWindow.unmaximize():mainWindow.maximize();break;case 'close':mainWindow.close();break;case 'server':openSettings();break;case 'reload':mainWindow.webContents.reload();break;case 'updates':updater?.check();break;case 'quit':quitting=true;app.quit();break;case 'toggle':case 'previous':case 'next':playerAction(action);break;default:throw new Error('不支持的操作');}return state();}
function createWindow(){
 const taskbarMessageIds=taskbarMessages();
 Menu.setApplicationMenu(null);
 mainWindow=new BrowserWindow({width:1360,height:900,minWidth:860,minHeight:640,title:'听屿',show:false,frame:false,roundedCorners:true,autoHideMenuBar:true,icon:path.join(__dirname,'icon.ico'),backgroundColor:'#f8f8fa',webPreferences:{preload:path.join(__dirname,'desktop-preload.cjs'),nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true}});
 mainWindow.setMenu(null);
 attachWindowCorners(mainWindow);
 taskbar=createTaskbarControls(mainWindow,nativeImage,playerAction,process.platform,taskbarMessageIds);
 startup=createStartupScreen(mainWindow,{retry:()=>{mainWindow.webContents.stop();mainWindow.loadURL(readServer()).catch(()=>{});},server:openSettings,minimize:()=>mainWindow.minimize(),close:()=>mainWindow.close()});
 mainWindow.webContents.on('did-start-navigation',(_,url,inPlace,isMainFrame)=>{if(isMainFrame&&!inPlace)taskbar.reset();});
 updater=createUpdater(mainWindow,value=>{quitting=value!==false;});updater.start();
 startupMonitor=watchStartup(mainWindow,startup,()=>new URL(readServer()).origin);
 mainWindow.loadURL(readServer()).catch(()=>{});
 mainWindow.webContents.on('page-title-updated',(event,title)=>{event.preventDefault();mainWindow.setTitle(title.includes('Alger')?'听屿':title);});
 mainWindow.webContents.setWindowOpenHandler(({url})=>{if(/^https?:\/\//i.test(url))shell.openExternal(url);return {action:'deny'};});
 mainWindow.webContents.on('will-navigate',(event,url)=>{if(new URL(url).origin!==new URL(readServer()).origin){event.preventDefault();if(/^https?:\/\//i.test(url))shell.openExternal(url);}});
 mainWindow.webContents.on('before-input-event',(event,input)=>{if(input.type!=='keyDown')return;const media={MediaPlayPause:'toggle',MediaPreviousTrack:'previous',MediaNextTrack:'next'};if(media[input.key]){event.preventDefault();playerAction(media[input.key]);}if(input.control&&input.key.toLowerCase()==='r'){event.preventDefault();mainWindow.webContents.reload();}});
 mainWindow.on('maximize',emitState);mainWindow.on('unmaximize',emitState);
 mainWindow.on('close',event=>{if(!quitting){event.preventDefault();mainWindow.hide();}});
 mainWindow.webContents.session.setPermissionRequestHandler((contents,permission,callback)=>callback(false));
 tray=new Tray(nativeImage.createFromPath(path.join(__dirname,'icon.png')).resize({width:24,height:24}));tray.setToolTip('听屿 · 安静听歌');tray.on('double-click',()=>{mainWindow.show();mainWindow.focus();});
 tray.setContextMenu(Menu.buildFromTemplate([{label:'打开听屿',click:()=>{mainWindow.show();mainWindow.focus();}},{label:'播放 / 暂停',click:()=>playerAction('toggle')},{label:'上一首',click:()=>playerAction('previous')},{label:'下一首',click:()=>playerAction('next')},{type:'separator'},{label:'检查更新…',click:()=>updater.check()},{label:'音乐站地址…',click:openSettings},{label:'在浏览器打开',click:()=>shell.openExternal(readServer())},{type:'separator'},{label:'退出听屿',click:()=>act('quit')}]));
}
ipcMain.on('desktop:page-ready',event=>{try{trusted(event);startupMonitor?.ready();}catch{}});
ipcMain.handle('desktop:state',event=>{trusted(event);return state();});
ipcMain.handle('desktop:action',(event,action)=>{trusted(event);return act(action);});
ipcMain.on('desktop:player-state',(event,value)=>{try{trusted(event);if(value&&typeof value==='object')taskbar?.update(value);}catch{/* Ignore subframes and documents outside the configured site. */}});
ipcMain.handle('server:get',event=>{if(event.sender!==settingsWindow?.webContents)throw new Error('无效请求');return readServer();});
ipcMain.handle('server:save',(event,value)=>{if(event.sender!==settingsWindow?.webContents)throw new Error('无效请求');const server=normalizeServer(value);fs.mkdirSync(app.getPath('userData'),{recursive:true});fs.writeFileSync(configFile(),JSON.stringify({server}),{mode:0o600});mainWindow.loadURL(server);mainWindow.show();settingsWindow.close();return true;});
if(!app.requestSingleInstanceLock())app.quit();else{app.on('second-instance',()=>{if(mainWindow){if(mainWindow.isMinimized())mainWindow.restore();mainWindow.show();mainWindow.focus();}});app.whenReady().then(createWindow);}
app.on('before-quit',()=>{quitting=true;startupMonitor?.dispose();});app.on('window-all-closed',()=>{if(quitting)app.quit();});
