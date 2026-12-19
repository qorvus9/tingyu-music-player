<template>
  <div class="listening-player" :class="{ 'is-expanded': expanded }">
    <section v-if="expanded" class="listening-stage" aria-label="正在播放" @wheel.passive="holdScroll">
      <header class="listening-stage-header">
        <button class="stage-icon collapse-player" aria-label="收起播放页" title="收起（Esc）" @click="collapse"><i class="ri-arrow-down-s-line" /></button>
        <span class="stage-caption">正在播放</span>
        <div class="stage-window-actions">
          <button class="stage-icon" :aria-label="settings.theme === 'dark' ? '切换浅色' : '切换深色'" title="切换主题" @click="settings.toggleTheme()"><i :class="settings.theme === 'dark' ? 'ri-sun-line' : 'ri-moon-line'" /></button>
          <template v-if="desktop">
            <button class="stage-icon" aria-label="最小化播放窗口" @click="desktop.action('minimize')"><i class="ri-subtract-line" /></button>
            <button class="stage-icon" aria-label="最大化或还原播放窗口" @click="desktop.action('maximize')"><i class="ri-checkbox-blank-line" /></button>
            <button class="stage-icon stage-close" aria-label="关闭到托盘" @click="desktop.action('close')"><i class="ri-close-line" /></button>
          </template>
        </div>
      </header>
      <div class="listening-stage-body">
        <div class="record-column">
          <div class="turntable" :class="{ playing: recordPlaying }">
            <svg class="tonearm" viewBox="0 0 240 200" aria-hidden="true"><defs><linearGradient id="listening-arm-metal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f4f6"/><stop offset=".5" stop-color="#b8bbc2"/><stop offset="1" stop-color="#e8e9ed"/></linearGradient></defs><circle cx="38" cy="24" r="11" fill="#8b8e96"/><circle cx="38" cy="24" r="6" fill="#e4e5e7"/><path d="M39 28 76 123Q79 131 88 139l52 39" fill="none" stroke="url(#listening-arm-metal)" stroke-width="6" stroke-linecap="round"/><path class="arm-head" d="m135 169 19 13-7 11-19-13z" fill="#e3e4e7"/><path d="m136 176 11 8" stroke="#9599a2" stroke-width="2"/></svg>
            <div class="record-rim"><div class="record-disc"><div class="record-label"><img v-if="cover" :src="cover" :alt="song.name + ' 封面'" draggable="false"/><i v-else class="ri-music-2-line" /></div><span class="record-spindle" /></div></div>
          </div>
        </div>
        <div class="listening-detail">
          <div class="listening-song-heading"><h1 :title="song.name">{{ song.name }}</h1><div class="listening-song-meta"><span>歌手：{{ artists }}</span><span v-if="album">专辑：{{ album }}</span></div></div>
          <nav class="listening-tabs" aria-label="播放页内容"><button :aria-selected="tab === 'lyrics'" :class="{ selected: tab === 'lyrics' }" @click="tab='lyrics'">歌词</button><button :aria-selected="tab === 'info'" :class="{ selected: tab === 'info' }" @click="tab='info'">歌曲信息</button></nav>
          <div v-if="tab === 'lyrics'" class="listening-lyrics-frame" @wheel.passive="holdScroll">
            <n-scrollbar ref="lyricScroll" :size="4" @scroll="onLyricScroll">
              <div ref="lyricBody" class="listening-lyrics-body">
                <p v-if="!lrcArray.length" class="listening-no-lyrics">{{ song.playLoading ? '正在准备歌词…' : '这首歌暂时没有歌词' }}</p>
                <button v-for="(line,index) in lrcArray" :key="index" class="listening-lyric-line" :class="{ current: index === nowIndex }" :data-line="index" :disabled="line.startTime === -1" :aria-label="'跳转歌词：' + line.text" @click="seekLyric(index)">
                  <span v-if="line.words?.length" class="lyric-words"><span v-for="(word,wordIndex) in line.words" :key="wordIndex" class="lyric-word" :style="wordStyle(index,word)">{{ word.text }}{{ word.space ? ' ' : '' }}</span></span><span v-else>{{ line.text || '♪' }}</span>
                  <small v-if="translation && line.trText">{{ line.trText }}</small>
                </button>
              </div>
            </n-scrollbar>
            <div class="listening-lyric-tools"><button v-if="hasTranslation" :class="{ enabled:translation }" :aria-pressed="translation" aria-label="显示歌词翻译" @click="translation=!translation">译</button><n-popover trigger="click" placement="top-end" :z-index="14010"><template #trigger><button aria-label="歌词时间校准" title="歌词时间校准"><i class="ri-time-line" /></button></template><div class="listening-offset"><span>歌词时间校准</span><button aria-label="歌词提前0.2秒" @click="adjustCorrectionTime(-.2)">−</button><output>{{ correctionTime.toFixed(1) }}s</output><button aria-label="歌词延后0.2秒" @click="adjustCorrectionTime(.2)">＋</button><button class="offset-reset" @click="adjustCorrectionTime(-correctionTime)">重置</button></div></n-popover></div>
          </div>
          <dl v-else class="listening-track-info"><div><dt>歌曲</dt><dd>{{ song.name }}</dd></div><div><dt>歌手</dt><dd>{{ artists }}</dd></div><div><dt>专辑</dt><dd>{{ album || '暂无专辑信息' }}</dd></div><div><dt>时长</dt><dd>{{ formatTime(duration) }}</dd></div><div><dt>来源</dt><dd>{{ source }}</dd></div></dl>
        </div>
      </div>
    </section>

    <div v-if="song.playbackError" class="playback-feedback" role="alert"><i class="ri-error-warning-line"/><span>{{ song.playbackError }}</span><button @click="togglePlayback">重试</button><button v-if="canChangeSource" @click="searchNetease">换网易云搜索</button></div>
    <div v-else-if="player.isRecoveringPlayback" class="playback-feedback loading-feedback" role="status">
      <span>音频传输中断，正在自动重连…</span>
      <button @click="player.handlePause()">停止重试</button>
    </div>
    <div v-else-if="song.playLoading && loadingSeconds >= 6" class="playback-feedback loading-feedback" role="status"><span>正在连接{{ source }}… {{ loadingSeconds }} 秒</span><button v-if="canChangeSource" @click="searchNetease">换网易云搜索</button><button @click="player.handlePause()">取消加载</button></div>
    <footer class="listening-bottom" aria-label="音乐播放控制">
      <input class="listening-progress" type="range" aria-label="播放进度" :min="0" :max="Math.max(duration,1)" step="0.1" :value="dragging ? draft : nowTime" :style="{ '--progress': progress + '%' }" :disabled="duration <= 0" :title="formatTime(nowTime) + ' / ' + formatTime(duration)" @pointerdown="beginSeek" @input="previewSeek" @change="finishSeek" @pointerup="finishSeek" @pointercancel="cancelSeek" />
      <div class="listening-bottom-left">
        <button v-if="!expanded" class="listening-cover-button" aria-label="展开播放页" title="展开播放页" @click="expand"><span class="listening-mini-disc"><img v-if="cover" :src="cover" alt=""/><i v-else class="ri-music-2-line" /></span><i class="ri-arrow-up-s-line cover-expand-icon" /></button>
        <button class="listening-track-caption" :aria-label="(expanded ? '收起播放页：' : '展开播放页：') + song.name" @click="expanded ? collapse() : expand()">
          <strong>{{ song.name }}</strong>
          <span class="flex items-center gap-1.5"><playback-quality /><span class="truncate">{{ artists }}</span></span>
        </button>
        <button class="bottom-icon favorite" :class="{ selected:isFavorite }" :aria-label="isFavorite ? '取消喜欢' : '喜欢这首歌'" :title="isFavorite ? '取消喜欢' : '喜欢'" @click="toggleFavorite"><i :class="isFavorite ? 'ri-heart-3-fill' : 'ri-heart-3-line'" /></button>
      </div>
      <div class="listening-main-controls"><button class="bottom-icon play-mode" :aria-label="'切换播放模式：' + playModeText" :title="playModeText" @click="togglePlayMode"><i :class="playModeIcon" /></button><button class="bottom-icon music-buttons-prev" aria-label="上一首" title="上一首" @click="handlePrev"><i class="ri-skip-back-fill" /></button><button class="listening-play music-buttons-play" :aria-label="song.playLoading ? '取消加载并暂停' : isPlaying ? '暂停' : '播放'" :title="song.playLoading ? '取消加载' : isPlaying ? '暂停' : '播放'" @click="togglePlayback"><svg v-if="song.playLoading" class="loading-spinner" viewBox="0 0 24 24" aria-label="正在加载音频"><circle class="spinner-track" cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 9 9"/></svg><i v-else :class="isPlaying ? 'ri-pause-fill' : 'ri-play-fill'" /></button><button class="bottom-icon music-buttons-next" aria-label="下一首" title="下一首" @click="handleNext"><i class="ri-skip-forward-fill" /></button><button class="bottom-icon queue-button" aria-label="打开播放列表" :title="'播放列表 · ' + player.playList.length" @click="player.setPlayListDrawerVisible(true)"><i class="ri-play-list-2-line" /></button></div>
      <div class="listening-bottom-right"><span class="listening-time">{{ formatTime(nowTime) }}<span> / {{ formatTime(duration) }}</span></span><button class="bottom-icon lyric-toggle" :class="{ selected:expanded }" aria-label="切换歌词页" title="歌词" @click="expanded ? collapse() : expand()">词</button><n-popover trigger="click" placement="top-end" :z-index="14010"><template #trigger><button class="bottom-icon volume-button" :aria-label="'音量设置，当前' + Math.round(volumeSlider) + '%'" title="音量" @wheel.prevent="handleVolumeWheel"><i :class="volumeIcon" /></button></template><div class="listening-volume"><button :aria-label="isMuted ? '取消静音' : '静音'" @click="mute"><i :class="volumeIcon" /></button><input v-model.number="volumeSlider" type="range" min="0" max="100" aria-label="音量"/><output>{{ Math.round(isMuted ? 0 : volumeSlider) }}%</output></div></n-popover></div>
    </footer>
  </div>
</template>
<script setup lang="ts">
import {computed,nextTick,onBeforeUnmount,onMounted,ref,watch} from 'vue';
import {useRouter} from 'vue-router';
import PlaybackQuality from './PlaybackQuality.vue';
import {usePlayerStore} from '@/store/modules/player';
import {useSettingsStore} from '@/store/modules/settings';
import {usePlaybackControl} from '@/hooks/usePlaybackControl';
import {useVolumeControl} from '@/hooks/useVolumeControl';
import {usePlayMode} from '@/hooks/usePlayMode';
import {useFavorite} from '@/hooks/useFavorite';
import {allTime,nowTime,nowIndex,lrcArray,setAudioTime,correctionTime,adjustCorrectionTime} from '@/hooks/MusicHook';
import {audioService} from '@/services/audioService';
import {getImgUrl} from '@/utils';
import type {IWordData} from '@/types/music';
const player=usePlayerStore(),settings=useSettingsStore(),desktop=(window as any).tingyuDesktop;
const {isPlaying,playMusicEvent,handleNext,handlePrev}=usePlaybackControl();
const {volumeSlider,volumeIcon,isMuted,mute,handleVolumeWheel}=useVolumeControl();
const {playModeIcon,playModeText,togglePlayMode}=usePlayMode();
const {isFavorite,toggleFavorite}=useFavorite();
const router=useRouter();
const song=computed(()=>player.playMusic);
const recordPlaying=computed(()=>isPlaying.value && !song.value.playLoading);
const canChangeSource=computed(()=>/^(kg|qq):/.test(String(song.value.id)));
const loadingSeconds=ref(0);
let loadingTimer:ReturnType<typeof setInterval>|undefined;
function togglePlayback(){if(song.value.playLoading)player.handlePause();else void playMusicEvent();}
function searchNetease(){player.handlePause();localStorage.setItem('catalogSource','163');collapse();void router.push({path:'/search-result',query:{keyword:song.value.name+' '+artists.value,type:1}});}
watch(()=>song.value.playLoading,(loading)=>{clearInterval(loadingTimer);loadingSeconds.value=0;if(loading)loadingTimer=setInterval(()=>loadingSeconds.value++,1000);},{immediate:true});
const artists=computed(()=>(song.value.ar || song.value.artists || song.value.song?.artists || []).map((a:any)=>a.name).join(' / ') || '未知歌手');
const album=computed(()=>song.value.al?.name || song.value.album?.name || '');
const source=computed(()=>String(song.value.id).startsWith('qq:') ? 'QQ 音乐' : String(song.value.id).startsWith('kg:') ? '酷狗音乐' : '网易云音乐');
const cover=computed(()=>getImgUrl(song.value.picUrl || song.value.al?.picUrl,'500y500'));
const duration=computed(()=>allTime.value || (song.value.dt || 0)/1000);
const expanded=computed(()=>player.musicFull),tab=ref('lyrics'),translation=ref(true);
const hasTranslation=computed(()=>lrcArray.value.some(line=>line.trText));
const lyricScroll=ref(),lyricBody=ref<HTMLElement>(),dragging=ref(false),draft=ref(0);
const progress=computed(()=>Math.min(100,Math.max(0,(dragging.value ? draft.value : nowTime.value)/Math.max(duration.value,1)*100)));
let manualScrollUntil=0,autoScrollUntil=0;
function formatTime(value:number){const sec=Math.max(0,Math.floor(value||0));return Math.floor(sec/60).toString().padStart(2,'0')+':'+(sec%60).toString().padStart(2,'0');}
function expand(){tab.value='lyrics';player.setMusicFull(true);void nextTick(scrollToLine);}
function collapse(){player.setMusicFull(false);}
function escape(event:KeyboardEvent){if(event.key==='Escape' && expanded.value && !player.playListDrawerVisible){collapse();}}
function beginSeek(){dragging.value=true;draft.value=nowTime.value;}
function previewSeek(event:Event){draft.value=Number((event.target as HTMLInputElement).value);if(!dragging.value)finishSeek(event);}
function finishSeek(event:Event){const value=Number((event.target as HTMLInputElement).value);audioService.seek(value);nowTime.value=value;draft.value=value;dragging.value=false;}
function cancelSeek(){dragging.value=false;}
function holdScroll(){manualScrollUntil=Date.now()+3000;}
function onLyricScroll(){if(Date.now()>autoScrollUntil)holdScroll();}
function scrollToLine(){if(!expanded.value||tab.value!=='lyrics'||Date.now()<manualScrollUntil)return;const line=lyricBody.value?.querySelector(`[data-line="${nowIndex.value}"]`) as HTMLElement;const viewport=lyricBody.value?.closest('.n-scrollbar-container') as HTMLElement;if(line&&viewport){autoScrollUntil=Date.now()+600;viewport.scrollTo({top:Math.max(0,line.offsetTop-viewport.clientHeight*.42+line.offsetHeight/2),behavior:'smooth'});}}
function seekLyric(index:number){setAudioTime(index);manualScrollUntil=0;void nextTick(scrollToLine);}
function wordStyle(index:number,word:IWordData){if(index!==nowIndex.value)return {};const elapsed=(nowTime.value+correctionTime.value)*1000;const fraction=Math.max(0,Math.min(1,(elapsed-word.startTime)/Math.max(word.duration,1)))*100;return {backgroundImage:`linear-gradient(90deg,var(--lp-lyric-active) ${fraction}%,var(--lp-lyric-muted) ${fraction}%)`,backgroundClip:'text',WebkitBackgroundClip:'text',color:'transparent'};}
watch([nowIndex,expanded,tab],()=>void nextTick(scrollToLine));
watch(()=>song.value.id,()=>{manualScrollUntil=0;tab.value='lyrics';void nextTick(scrollToLine);});
onMounted(()=>document.addEventListener('keydown',escape));
onBeforeUnmount(()=>{document.removeEventListener('keydown',escape);clearInterval(loadingTimer);});
</script>
<style scoped>
.listening-player{--lp-bg:#fff;--lp-text:#252630;--lp-muted:#8a8c99;--lp-border:#ececf1;--lp-stage-top:#eeeef1;--lp-stage-bottom:#f8f8fa;--lp-button:#f1f1f4;--lp-lyric-muted:#999ba5;--lp-lyric-active:#252630;color:var(--lp-text)}
.dark .listening-player{--lp-bg:#14141b;--lp-text:#eeedf2;--lp-muted:#888792;--lp-border:#29292f;--lp-stage-top:#282829;--lp-stage-bottom:#181819;--lp-button:#303032;--lp-lyric-muted:#89898b;--lp-lyric-active:#fff}
.listening-stage{position:absolute;inset:0 0 82px;z-index:12000;display:flex;flex-direction:column;min-height:0;background:linear-gradient(160deg,var(--lp-stage-top),var(--lp-stage-bottom) 80%);overflow:hidden}
.listening-stage-header{height:76px;flex-shrink:0;display:flex;align-items:center;padding:0 27px;gap:12px;user-select:none;-webkit-app-region:drag}
.stage-icon{width:35px;height:34px;display:grid;place-items:center;font-size:20px;color:var(--lp-muted);border-radius:6px;-webkit-app-region:no-drag}.stage-icon:hover{background:#8882;color:var(--lp-text)}.collapse-player{font-size:26px;color:var(--lp-text)}.stage-caption{font-size:11px;letter-spacing:1px;color:var(--lp-muted)}.stage-window-actions{display:flex;align-items:center;margin-left:auto;gap:2px}.stage-close:hover{background:#e3485d;color:white}
.listening-stage-body{display:grid;grid-template-columns:46% minmax(0,1fr);gap:26px;width:100%;max-width:1440px;flex:1;min-height:0;align-self:center;padding:6px 7% 0 5%}
.record-column{display:flex;align-items:center;justify-content:center;min-width:0;padding-bottom:35px}.turntable{width:min(36vw,44vh,390px);height:min(36vw,44vh,390px);position:relative;margin-top:22px}.record-rim{padding:12px;border-radius:50%;background:linear-gradient(135deg,#454547,#111113 45%,#343436);box-shadow:0 10px 35px #0003,inset 0 1px 1px #ffffff25;width:100%;height:100%}.record-disc{width:100%;height:100%;border-radius:50%;position:relative;display:grid;place-items:center;background:repeating-radial-gradient(circle at center,#161618 0,#161618 1px,#222224 2px,#111113 3px,#1e1e20 4px);box-shadow:inset 0 0 0 2px #09090b;animation:record-turn 24s linear infinite;animation-play-state:paused}.playing .record-disc{animation-play-state:running}.record-label{width:66%;height:66%;border-radius:50%;overflow:hidden;background:#343439;display:grid;place-items:center;color:#888;font-size:50px;border:6px solid #111113;box-shadow:0 0 0 1px #ffffff0d}.record-label img{width:100%;height:100%;object-fit:cover}.record-spindle{position:absolute;left:calc(50% - 4px);top:calc(50% - 4px);width:8px;height:8px;background:#e5e5e5;border:2px solid #777;border-radius:50%;box-shadow:0 1px 2px #0009}.tonearm{position:absolute;z-index:2;width:68%;height:auto;top:-24%;left:48%;transform-box:view-box;transform-origin:15.8333% 12%;transform:rotate(-30deg);transition:transform .65s cubic-bezier(.22,.61,.36,1)!important;filter:drop-shadow(0 3px 2px #0005);pointer-events:none}.playing .tonearm{transform:rotate(0deg)}
.listening-detail{display:flex;flex-direction:column;min-width:0;min-height:0;padding:0 0 15px 10px}.listening-song-heading h1{font-size:26px;font-weight:550;line-height:1.4;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;margin-bottom:10px;letter-spacing:.1px}.listening-song-meta{display:flex;gap:8px 24px;flex-wrap:wrap;font-size:12px;color:var(--lp-muted);line-height:1.7}.listening-song-meta>span{max-width:100%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.listening-tabs{display:flex;align-self:flex-start;gap:3px;border-radius:18px;padding:4px;background:#8881;margin:22px 0 17px;flex-shrink:0}.listening-tabs button{padding:3px 12px;border-radius:12px;color:var(--lp-muted);font-size:12px}.listening-tabs button.selected{background:#8883;color:var(--lp-text);font-weight:550}.listening-lyrics-frame{position:relative;flex:1;min-height:0;mask-image:linear-gradient(to bottom,transparent,black 9%,black 87%,transparent);padding-right:4px}.listening-lyrics-frame>.n-scrollbar{height:100%}.listening-lyrics-body{position:relative;padding:100px 4px 180px;min-height:100%}.listening-lyric-line{display:block;width:100%;text-align:left;font-size:21px;font-weight:500;line-height:1.55;padding:11px 0;color:var(--lp-lyric-muted);border-radius:5px;word-break:break-word}.listening-lyric-line:hover{color:var(--lp-text)}.listening-lyric-line.current{color:var(--lp-lyric-active);font-weight:600}.listening-lyric-line small{display:block;font-size:16px;line-height:1.6;margin-top:2px;font-weight:400}.listening-no-lyrics{font-size:15px;color:var(--lp-muted);padding-top:60px}.listening-lyric-tools{position:absolute;right:8px;bottom:18px;display:flex;gap:6px;opacity:0;transition:opacity .15s}.listening-lyrics-frame:hover .listening-lyric-tools,.listening-lyric-tools:focus-within{opacity:1}.listening-lyric-tools>button{width:28px;height:28px;border-radius:5px;font-size:15px;background:var(--lp-button);color:var(--lp-muted)}.listening-lyric-tools button.enabled{color:var(--lp-text)}.listening-track-info{padding-top:35px;font-size:13px;color:var(--lp-muted)}.listening-track-info>div{display:flex;gap:24px;margin-bottom:20px}.listening-track-info dt{width:38px;flex-shrink:0}.listening-track-info dd{color:var(--lp-text);overflow-wrap:anywhere}
.listening-bottom{position:absolute;inset:auto 0 0;height:82px;z-index:12001;background:var(--lp-bg);border-top:1px solid var(--lp-border);display:grid;grid-template-columns:minmax(230px,1fr) 240px minmax(230px,1fr);align-items:center;padding:0 30px;gap:10px;color:var(--lp-text)}
.listening-progress{appearance:none;-webkit-appearance:none;position:absolute;inset:-4px 0 auto;width:100%;height:7px;background:transparent;cursor:pointer;margin:0;outline:none;z-index:1;--progress:0%}.listening-progress::-webkit-slider-runnable-track{height:2px;background:linear-gradient(to right,#ef405b var(--progress),var(--lp-border) var(--progress));border-radius:0}.listening-progress::-webkit-slider-thumb{appearance:none;-webkit-appearance:none;width:8px;height:8px;background:#ef405b;border-radius:50%;margin-top:-3px;opacity:0}.listening-progress:hover::-webkit-slider-thumb,.listening-progress:focus-visible::-webkit-slider-thumb{opacity:1}.listening-progress::-moz-range-track{height:2px;background:var(--lp-border)}.listening-progress::-moz-range-progress{height:2px;background:#ef405b}.listening-progress::-moz-range-thumb{width:7px;height:7px;border:0;background:#ef405b;border-radius:50%}
.listening-bottom-left{display:flex;align-items:center;min-width:0;gap:13px}.listening-cover-button{width:48px;height:48px;position:relative;flex-shrink:0}.listening-mini-disc{display:grid;place-items:center;border-radius:50%;width:48px;height:48px;background:repeating-radial-gradient(circle,#222 0,#222 1px,#333 2px,#111 3px);padding:8px;color:#aaa}.listening-mini-disc>img{width:100%;height:100%;object-fit:cover;border-radius:50%}.cover-expand-icon{position:absolute;inset:0;display:grid;place-items:center;color:#fff;border-radius:50%;font-size:25px;background:#0005;opacity:0}.listening-cover-button:hover .cover-expand-icon{opacity:1}.listening-track-caption{display:flex;flex-direction:column;gap:5px;min-width:0;text-align:left;max-width:250px}.listening-track-caption strong{font-size:13px;font-weight:550;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;width:100%}.listening-track-caption>span{font-size:11px;color:var(--lp-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}.bottom-icon{width:29px;height:32px;display:grid;place-items:center;flex-shrink:0;font-size:21px;color:var(--lp-muted);border-radius:5px}.bottom-icon:hover{color:var(--lp-text);background:#8881}.bottom-icon.selected{color:#ef405b}.favorite{margin-left:3px;font-size:21px}.listening-main-controls{display:flex;align-items:center;justify-content:center;gap:17px}.listening-main-controls .bottom-icon{font-size:20px}.listening-play{width:40px;height:40px;border-radius:50%;background:#ff3155;color:#fff;display:grid;place-items:center;font-size:26px;flex-shrink:0}.listening-play:hover{background:#ff4b6a}.listening-play>i{display:block;line-height:1;width:1em;height:1em}.listening-play>.ri-play-fill{transform:translateX(1px)}.is-expanded .listening-play{background:var(--lp-button);color:var(--lp-text)}.is-expanded .listening-play:hover{background:#8884}.listening-bottom-right{display:flex;align-items:center;justify-content:flex-end;gap:13px;min-width:0}.listening-time{font-variant-numeric:tabular-nums;font-size:10px;color:var(--lp-muted);margin-right:8px}.lyric-toggle{font-size:18px}.listening-volume{display:flex;align-items:center;gap:12px;padding:6px;font-size:12px}.listening-volume>button{font-size:20px}.listening-volume>input{width:100px;accent-color:#ef405b}.listening-volume>output{min-width:29px;font-size:11px;font-variant-numeric:tabular-nums}.listening-offset{display:flex;align-items:center;gap:10px;font-size:12px}.listening-offset>span{margin-right:10px}.listening-offset>button{min-width:25px;height:26px;border-radius:5px;background:#8882}.listening-offset>output{font-size:11px;min-width:30px;text-align:center}.listening-offset .offset-reset{font-size:11px;padding:0 8px}
.listening-player button:focus-visible{outline:2px solid #ef405b;outline-offset:3px}.loading-spinner{display:block;width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;transform-box:fill-box;transform-origin:center;animation:record-turn .8s linear infinite}.spinner-track{opacity:.22}.playback-feedback{position:absolute;bottom:96px;left:50%;transform:translateX(-50%);z-index:14020;max-width:calc(100% - 48px);display:flex;align-items:center;gap:12px;padding:12px 16px;border:1px solid var(--lp-border);border-radius:8px;background:var(--lp-bg);color:var(--lp-text);font-size:12px;box-shadow:0 6px 25px #0002}.playback-feedback>i{color:#ef405b;font-size:18px}.playback-feedback>button{color:#ef405b;white-space:nowrap}.loading-feedback{color:var(--lp-muted)}
@keyframes record-turn{to{transform:rotate(360deg)}}
@media(max-width:1100px){.listening-bottom{padding:0 24px;grid-template-columns:minmax(200px,1fr) 224px minmax(160px,1fr);gap:5px}.listening-main-controls{gap:13px}.listening-bottom-right{gap:10px}.listening-stage-body{padding:4px 6% 0 4%;gap:26px}.listening-song-heading h1{font-size:24px}.turntable{width:min(36vw,43vh);height:min(36vw,43vh)}.listening-lyric-line{font-size:19px}.listening-lyric-line small{font-size:15px}.listening-track-caption{max-width:200px}}
@media(max-width:920px){.listening-time{display:none}.listening-bottom{grid-template-columns:minmax(200px,1fr) 215px 120px;padding:0 20px}.listening-track-caption{max-width:160px}.listening-song-heading h1{font-size:22px}.listening-stage-body{grid-template-columns:44% minmax(0,1fr);gap:20px}.listening-lyrics-body{padding-top:70px}.listening-stage-header{height:64px}.listening-song-meta{font-size:11px}.listening-lyric-line{font-size:18px}}
@media(prefers-reduced-motion:reduce){.record-disc,.loading-spinner{animation:none}.tonearm{transition:none!important}}
</style>
