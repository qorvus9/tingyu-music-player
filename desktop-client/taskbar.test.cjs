const test=require('node:test'),assert=require('node:assert/strict'),{EventEmitter}=require('node:events');
const {createTaskbarControls}=require('./taskbar.cjs');
function setup(t){
 t.mock.timers.enable({apis:['setTimeout','setInterval']});
 const w=new EventEmitter();let reject=true,calls=0,buttons,visible=true,minimized=false,destroyed=false,commands=[];
 Object.assign(w,{isDestroyed:()=>destroyed,isVisible:()=>visible,isMinimized:()=>minimized,setThumbnailToolTip:()=>{},setThumbarButtons:b=>{calls++;if(reject)return false;buttons=b;return true;}});
 const hooks=new Map();w.hookWindowMessage=(id,fn)=>hooks.set(id,fn);w.unhookWindowMessage=id=>hooks.delete(id);
 const controls=createTaskbarControls(w,{createFromPath:()=>({})},c=>commands.push(c),'win32',{buttonCreated:50001,taskbarCreated:50002});
 t.after(()=>{controls.dispose();t.mock.timers.reset();});
 return {w,controls,commands,calls:()=>calls,buttons:()=>buttons,accept:()=>reject=false,created:()=>{hooks.get(50001)();t.mock.timers.tick(1);},rebuilt:()=>hooks.get(50002)(),lose:()=>{buttons=null;},setHidden:()=>visible=false,setMinimized:()=>minimized=true,setDestroyed:()=>destroyed=true};
}
test('taskbar creation delayed beyond show recovers without player-state changes',t=>{
 const s=setup(t);s.w.emit('show');s.controls.update({available:true,title:'歌曲',playing:false});assert.equal(s.buttons(),undefined);
 t.mock.timers.tick(16000);assert.equal(s.calls(),0,'must not call native add/update before the shell notification');
 s.created();assert(s.calls()>0);s.accept();t.mock.timers.tick(1000);assert.deepEqual(s.buttons().map(b=>b.tooltip),['上一首','播放','下一首']);
 s.buttons()[1].click();assert.deepEqual(s.commands,['toggle']);
});
test('taskbar recreated while minimized recovers same paused state and actions',t=>{
 const s=setup(t);s.accept();s.controls.update({available:true,title:'歌曲',playing:false});s.created();t.mock.timers.tick(3000);
 s.setHidden();s.setMinimized();s.lose();t.mock.timers.tick(15000);assert(s.buttons());assert.equal(s.buttons()[1].tooltip,'播放');
 s.buttons()[0].click();s.buttons()[2].click();assert.deepEqual(s.commands,['previous','next']);
});
test('restore forces registration, loading state survives and empty queue disables old callbacks',t=>{
 const s=setup(t);s.accept();s.controls.update({available:true,title:'歌曲',loading:true});s.created();s.lose();s.w.emit('restore');
 assert.equal(s.buttons()[1].tooltip,'取消加载');const callback=s.buttons()[1].click;
 s.controls.reset();assert(s.buttons().every(b=>b.flags.includes('disabled')));callback();assert.deepEqual(s.commands,[]);
});
test('native registration errors retry without crashing; closed windows stop all timers',t=>{
 const s=setup(t);s.w.setThumbarButtons=()=>{throw Error('shell not ready');};assert.doesNotThrow(()=>s.controls.update({available:true}));
 assert.doesNotThrow(()=>s.created());
 s.w.emit('closed');const calls=s.calls();t.mock.timers.tick(60000);assert.equal(s.calls(),calls);assert.equal(s.w.listenerCount('focus'),0);
});
test('hide and new taskbar creation wait for a fresh shell notification',t=>{
 const s=setup(t);s.accept();s.controls.update({available:true,title:'歌曲'});s.created();t.mock.timers.tick(4000);
 s.w.emit('hide');s.lose();const count=s.calls();s.w.emit('show');t.mock.timers.tick(20000);assert.equal(s.calls(),count);s.created();assert(s.buttons());
 s.rebuilt();s.lose();const after=s.calls();t.mock.timers.tick(20000);assert.equal(s.calls(),after);s.created();assert(s.buttons());
});
