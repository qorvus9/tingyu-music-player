let current={phase:'idle'};
const $=id=>document.getElementById(id),mb=n=>(n/1024/1024).toFixed(1)+' MB';
window.tingyuUpdate.onStatus(state=>{
 current=state;document.documentElement.dataset.theme=state.theme||'dark';document.body.dataset.phase=state.phase;
 $('version').textContent=state.version?state.currentVersion+'  →  '+state.version:'当前版本 '+state.currentVersion;
 $('heading').textContent=state.phase==='downloading'?'正在更新听屿':state.phase==='installing'?'即将重新打开':state.phase==='current'?'已是最新版本':state.phase==='error'?'更新暂时中断':state.phase==='checking'?'检查新版本':'发现新版本';
 $('tag').hidden=!['available','downloading','downloaded'].includes(state.phase);$('message').textContent=state.message;
 $('notes').replaceChildren();for(const line of (state.notes||'为你检查最新的功能与体验改进').split('\n').filter(Boolean)){const li=document.createElement('li');li.textContent=line;$('notes').append(li);}
 const busy=['checking','downloading','installing'].includes(state.phase),showProgress=['downloading','downloaded'].includes(state.phase);
 $('progress').hidden=!showProgress;$('progress').value=state.percent||0;$('percentage').textContent=showProgress?Math.floor(state.percent||0)+'%':'';
 $('detail').textContent=state.phase==='downloading'?mb(state.transferred||0)+' / '+mb(state.total||0):state.phase==='available'&&state.total?'下载大小 '+mb(state.total):'';
 $('primary').textContent=state.phase==='available'?'立即更新':state.phase==='downloaded'?'安装并重启':state.phase==='error'?'重新尝试':busy?state.phase==='downloading'?'正在下载':state.phase==='installing'?'正在安装':'正在检查':'检查更新';
 $('primary').disabled=busy||state.phase==='unsupported';$('later').textContent=state.phase==='downloading'?'后台下载':['current','error'].includes(state.phase)?'关闭':'稍后再说';$('later').disabled=state.phase==='installing';$('close').disabled=state.phase==='installing';
 $('foot').textContent=state.phase==='downloading'?'下载完成后将自动安装并重启':'更新后保留登录、收藏与历史';
});
$('primary').onclick=()=>window.tingyuUpdate.action(['available','downloaded'].includes(current.phase)||current.phase==='error'&&current.version?'update':'check');$('later').onclick=$('close').onclick=()=>window.tingyuUpdate.action('later');
