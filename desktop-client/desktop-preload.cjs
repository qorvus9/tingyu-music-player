'use strict';
const { contextBridge, ipcRenderer } = require('electron');
const actions=new Set(['minimize','maximize','close','server','reload','updates','quit','toggle','previous','next']);
contextBridge.exposeInMainWorld('tingyuDesktop',Object.freeze({
  state:()=>ipcRenderer.invoke('desktop:state'),
  action:action=>actions.has(action)?ipcRenderer.invoke('desktop:action',action):Promise.reject(new Error('不支持的操作')),
  onState:callback=>{const listener=(_,state)=>callback(state);ipcRenderer.on('desktop:state-change',listener);return ()=>ipcRenderer.removeListener('desktop:state-change',listener);}
}));
window.addEventListener('DOMContentLoaded',()=>{
  let lastPlayerState = '';
  let playerStateQueued = false;
  function reportPlayerState() {
    playerStateQueued = false;
    const player = document.querySelector('.listening-bottom');
    const toggle = player?.querySelector('.music-buttons-play');
    const label = toggle?.getAttribute('aria-label') || '';
    const title = player?.querySelector('.listening-track-caption strong')?.textContent || '';
    const state = {
      available: Boolean(toggle && !toggle.disabled && title.trim()),
      playing: label === '暂停',
      loading: label.includes('取消加载'),
      title: title.trim().slice(0, 120)
    };
    const signature = JSON.stringify(state);
    if (signature !== lastPlayerState) {
      lastPlayerState = signature;
      ipcRenderer.send('desktop:player-state', state);
    }
  }
  const playerObserver = new MutationObserver(() => {
    if (!playerStateQueued) {
      playerStateQueued = true;
      queueMicrotask(reportPlayerState);
    }
  });
  playerObserver.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['aria-label', 'disabled'] });
  reportPlayerState();
  const style=document.createElement('style');
  style.textContent='#tingyu-login-caption{position:fixed;inset:0 0 auto;height:42px;display:flex;align-items:center;padding-left:20px;z-index:2147483640;color:#525a67;background:transparent;font:14px system-ui;-webkit-app-region:drag;user-select:none}#tingyu-login-caption span{font-weight:650;letter-spacing:3px}#tingyu-login-caption div{margin-left:auto;display:flex;height:100%;-webkit-app-region:no-drag}#tingyu-login-caption button{border:0;background:transparent;color:inherit;width:42px;font-size:18px;cursor:pointer}#tingyu-login-caption button:hover{background:#8882}#tingyu-login-caption button:last-child:hover{background:#e7475c;color:#fff}';
  document.head.append(style);
  const fallback=document.createElement('header');fallback.id='tingyu-login-caption';
  const name=document.createElement('span');name.textContent='听屿';fallback.append(name);
  const controls=document.createElement('div');fallback.append(controls);
  for(const [action,label,text] of [['minimize','最小化','−'],['maximize','最大化','□'],['close','关闭到托盘','×']]){
    const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',label);b.title=label;b.textContent=text;b.onclick=()=>ipcRenderer.invoke('desktop:action',action);controls.append(b);
  }
  let pageReported=false;
  function sync(){if(document.querySelector('.tingyu-titlebar')){fallback.remove();}else if(!fallback.isConnected){document.body.append(fallback);}
    if(!pageReported && document.querySelector('.layout-page, .mobile-layout, .mini-layout, form[action="/_login"], input[name="password"]')){pageReported=true;queueMicrotask(()=>ipcRenderer.send('desktop:page-ready'));}
  }
  const observer=new MutationObserver(sync);observer.observe(document.body,{childList:true,subtree:true});sync();
});
