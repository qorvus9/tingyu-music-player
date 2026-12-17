<template>
  <div class="tingyu-home home-container">
    <n-scrollbar
      ><div class="tingyu-home-content">
        <nav class="home-tabs" aria-label="发现音乐分类">
          <button class="selected" aria-current="page">为你推荐</button
          ><button @click="router.push('/list')">歌单</button
          ><button @click="router.push('/toplist')">排行榜</button
          ><button @click="router.push('/album')">最新专辑</button><span>{{ dateLabel }}</span>
        </nav>
        <div v-if="loading" class="feature-grid" aria-label="正在加载推荐">
          <div v-for="i in 5" :key="i" class="feature skeleton-shimmer" />
        </div>
        <div v-else class="feature-grid" aria-label="为你精选">
          <button class="feature daily" @click="openDaily">
            <img v-if="dailyCover" :src="getImgUrl(dailyCover, '400y400')" alt="" />
            <div class="feature-shade" />
            <span class="feature-top"><i class="ri-calendar-check-line" /> 为你推荐</span
            ><span class="calendar-day">{{ day }}</span>
            <div class="feature-bottom">
              <span>{{
                dailySongs.length ? '发现常听歌手的其他作品' : '根据你的播放历史推荐'
              }}</span>
              <small>{{ dailySongs.length ? '查看推荐列表' : '查看播放历史' }}</small>
            </div>
            <span class="feature-play"><i class="ri-play-fill" /></span>
          </button>
          <button
            v-for="item in features"
            :key="item.key"
            class="feature"
            :class="item.key"
            @click="item.action()"
          >
            <img v-if="item.cover" :src="getImgUrl(item.cover, '400y400')" alt="" />
            <div class="feature-shade" />
            <span class="feature-top"><i :class="item.icon" /> {{ item.title }}</span>
            <div class="feature-bottom">
              <span>{{ item.subtitle }}</span><small>{{ item.caption }}</small>
            </div>
            <span class="feature-play"><i class="ri-arrow-right-up-line" /></span>
          </button>
        </div>
        <div v-if="loadError" class="home-error">
          <span>{{ loadError }}</span><button @click="loadHome">重新加载</button>
        </div>
        <section class="home-section" aria-label="根据播放历史推荐">
          <header>
            <span class="section-title">根据播放历史推荐</span>
            <button v-if="dailySongs.length" class="play-all" @click="playSongs(dailySongs)">
              <i class="ri-play-circle-line" /> 播放全部
            </button>
          </header>
          <div v-if="dailySongs.length" class="song-grid">
            <button
              v-for="(song, index) in dailySongs"
              :key="song.id"
              class="song-row"
              @click="playSong(song, dailySongs)"
            >
              <span class="song-index">{{ String(index + 1).padStart(2, '0') }}</span>
              <div class="song-cover">
                <img
                  :src="getImgUrl(song.picUrl || song.al?.picUrl, '120y120')"
                  alt=""
                  loading="lazy"
                /><i class="ri-play-fill" />
              </div>
              <span class="song-copy"
                ><strong>{{ song.name }}</strong
                ><small>{{ artistNames(song) }}</small></span
              ><i class="ri-play-circle-line song-end" />
            </button>
          </div>
          <div v-else class="home-error" role="status">
            <span>{{ recommendationMessage }}</span>
            <button v-if="recommendationFailed" @click="recommendationRetry++">重试</button>
          </div>
        </section>
        <section class="home-section">
          <header>
            <button class="section-title" @click="router.push('/list')">
              热门歌单 <i class="ri-arrow-right-s-line" /></button
            ><button
              class="refresh"
              title="换一批歌单"
              aria-label="换一批歌单"
              @click="refreshPlaylists"
            >
              <i class="ri-refresh-line" />
            </button>
          </header>
          <div class="playlist-grid">
            <article v-for="item in displayedPlaylists" :key="item.id" class="playlist-card">
              <div class="playlist-cover">
                <button
                  class="cover-link"
                  :aria-label="'打开歌单：' + item.name"
                  @click="openPlaylist(item)"
                >
                  <img
                    :src="getImgUrl(item.picUrl, '400y400')"
                    :alt="item.name"
                    loading="lazy"
                  /><span class="play-count"
                    ><i class="ri-headphone-line" /> {{ formatNumber(item.playCount || 0) }}</span
                  ><span class="hover-play"><i class="ri-play-fill" /></span></button
                ><button
                  class="save-playlist"
                  :class="{ saved: has(item.id) }"
                  :aria-label="(has(item.id) ? '取消收藏歌单：' : '收藏歌单：') + item.name"
                  :title="has(item.id) ? '取消收藏' : '收藏歌单'"
                  @click="toggle(item)"
                >
                  <i :class="has(item.id) ? 'ri-bookmark-fill' : 'ri-bookmark-line'" />
                </button>
              </div>
              <button class="playlist-name" @click="openPlaylist(item)">{{ item.name }}</button>
            </article>
            <template v-if="loading"
              ><div v-for="i in 10" :key="i" class="playlist-card">
                <div class="playlist-placeholder skeleton-shimmer" />
                <div class="text-placeholder skeleton-shimmer" /></div
            ></template>
          </div>
        </section>
        <section v-if="songs.length" class="home-section">
          <header>
            <span class="section-title">新歌速递</span>
            <button class="play-all" @click="playSongs(songs)">
              <i class="ri-play-circle-line" /> 播放全部
            </button>
          </header>
          <div class="song-grid">
            <button
              v-for="(song, index) in songs.slice(0, 9)"
              :key="song.id"
              class="song-row"
              @click="playSong(song, songs)"
            >
              <span class="song-index">{{ String(index + 1).padStart(2, '0') }}</span>
              <div class="song-cover">
                <img
                  :src="getImgUrl(song.picUrl || song.al?.picUrl, '120y120')"
                  alt=""
                  loading="lazy"
                /><i class="ri-play-fill" />
              </div>
              <span class="song-copy"
                ><strong>{{ song.name }}</strong
                ><small>{{ artistNames(song) }}</small></span
              ><i class="ri-play-circle-line song-end" />
            </button>
          </div>
        </section>
        <section v-if="artists.length" class="home-section">
          <header>
            <span class="section-title">值得一听的音乐人</span
            ><span class="section-note">让喜欢的声音，常伴左右</span>
          </header>
          <div class="artist-grid">
            <button
              v-for="artist in artists.slice(0, 6)"
              :key="artist.id"
              @click="router.push('/artist/detail/' + artist.id)"
            >
              <img
                :src="getImgUrl(artist.picUrl || artist.img1v1Url, '160y160')"
                :alt="artist.name"
                loading="lazy"
              /><span>{{ artist.name }}</span>
            </button>
          </div>
        </section>
        <footer class="home-footer">
          <img :src="'/alger/icon-192.png?v=1.2.0'" alt="" /><span>听屿</span
          ><span class="footer-line" /><small>留一座小岛，安静听歌。</small>
        </footer>
      </div></n-scrollbar
    >
  </div>
</template>
<script setup lang="ts">
defineOptions({ name: 'ListeningHome' });
import { computed, onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { navigateToMusicList } from '@/components/common/MusicListNavigator';
import { useSavedPlaylists } from '@/composables/useSavedPlaylists';
import { useRecommendStore } from '@/store/modules/recommend';
import { usePlayHistoryStore } from '@/store/modules/playHistory';
import { usePlayerStore } from '@/store/modules/player';
import type { SongResult } from '@/types/music';
import {
  rankRecommendations,
  recommendationArtists,
  songsByArtist,
  type RecommendationArtist
} from '@/utils/historyRecommendations';
import request from '@/utils/request';
import { formatNumber, getImgUrl } from '@/utils';
const router = useRouter(),
  recommend = useRecommendStore(),
  player = usePlayerStore();
const { has, toggle } = useSavedPlaylists();
const history = usePlayHistoryStore();
const seeds = computed(() => recommendationArtists(history.musicHistory));
const candidateGroups = ref<SongResult[][]>([]);
const recommendationLoading = ref(false);
const recommendationFailed = ref(false);
const recommendationRetry = ref(0);
const dailySongs = computed(() =>
  rankRecommendations(candidateGroups.value, history.musicHistory, player.dislikeList)
);
const recommendationMessage = computed(() => {
  if (recommendationLoading.value) return '正在查找你常听的音乐人的作品…';
  if (recommendationFailed.value) return '曲库暂时无法加载，请稍后重试。';
  if (!seeds.value.length) return '播放几首歌后，这里会推荐你听过的音乐人的其他作品。';
  return '这次没有找到你还没听过的作品。';
});

async function findSongs(artist: RecommendationArtist, signal: AbortSignal) {
  const sources = [artist.source, artist.source === '163' ? 'qq' : '163'];
  let result: SongResult[] | undefined;
  for (const source of sources) {
    try {
      const config = {
        params: { keywords: artist.name, type: 1, limit: 40, source },
        signal,
        timeout: 5000,
        suppressErrorToast: true
      };
      const { data } = await request.get<{ result?: { songs?: SongResult[] } }>(
        '/cloudsearch',
        config
      );
      const matches = songsByArtist(data.result?.songs || [], artist);
      result = result ? [...result, ...matches] : matches;
      if (rankRecommendations([result], history.musicHistory, player.dislikeList, 1).length) break;
    } catch (error) {
      if (signal.aborted) throw error;
    }
  }
  if (!result) throw new Error('Unable to load artist tracks');
  return result;
}

watch(
  [() => JSON.stringify(seeds.value), recommendationRetry],
  async (_, __, onCleanup) => {
    const controller = new AbortController();
    onCleanup(() => controller.abort());
    candidateGroups.value = [];
    recommendationFailed.value = false;
    recommendationLoading.value = seeds.value.length > 0;
    const results = await Promise.allSettled(
      seeds.value.map((artist) => findSongs(artist, controller.signal))
    );
    if (controller.signal.aborted) return;
    candidateGroups.value = results.flatMap((result) =>
      result.status === 'fulfilled' ? [result.value] : []
    );
    recommendationFailed.value = results.length > 0 && candidateGroups.value.length === 0;
    recommendationLoading.value = false;
  },
  { immediate: true }
);

const loading = ref(true),
  loadError = ref(''),
  playlists = ref<any[]>([]),
  songs = ref<any[]>([]),
  artists = ref<any[]>([]),
  albums = ref<any[]>([]),
  page = ref(0);
const now = new Date(),
  day = now.getDate(),
  dateLabel = now.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' });
const dailyCover = computed(() => dailySongs.value[0]?.picUrl || dailySongs.value[0]?.al?.picUrl);
const displayedPlaylists = computed(() =>
  playlists.value.slice(page.value * 12, page.value * 12 + 12)
);
const features = computed(() => [
  {
    key: 'new-releases',
    title: '新鲜上架',
    subtitle: albums.value[0]?.name || '听见新的心动',
    caption: albums.value[0]?.artists?.[0]?.name || '新碟 · 新声音',
    icon: 'ri-disc-line',
    cover: albums.value[0]?.picUrl,
    action: () => (albums.value[0] ? openAlbum(albums.value[0]) : router.push('/album'))
  },
  {
    key: 'charts',
    title: '人气热歌',
    subtitle: '好歌，总会被听见',
    caption: '看看大家最近都在听什么',
    icon: 'ri-bar-chart-line',
    cover: playlists.value[3]?.picUrl,
    action: () => router.push('/toplist')
  },
  {
    key: 'discover',
    title: '遇见喜欢',
    subtitle: playlists.value[1]?.name || '把心情交给音乐',
    caption: '精选歌单 · 慢慢发现',
    icon: 'ri-compass-3-line',
    cover: playlists.value[1]?.picUrl,
    action: () => (playlists.value[1] ? openPlaylist(playlists.value[1]) : router.push('/list'))
  },
  {
    key: 'favorites',
    title: '我的喜欢',
    subtitle: '收藏每一次心动',
    caption: player.favoriteList.length
      ? player.favoriteList.length + ' 首歌，属于你的声音'
      : '听过以后，还想再听',
    icon: 'ri-heart-3-line',
    cover: playlists.value[5]?.picUrl,
    action: () => router.push('/favorite')
  }
]);
async function loadHome() {
  loading.value = true;
  loadError.value = '';
  try {
    const { data } = await request.get('/bootstrap', { timeout: 18000 });
    const values = data.data;
    playlists.value = values.playlists?.result || [];
    songs.value = (values.newSongs?.result || []).map((s: any) => ({
      ...s,
      source: 'netease',
      picUrl: s.picUrl || s.al?.picUrl
    }));
    artists.value = values.artists?.artists || [];
    albums.value = values.albums?.albums || [];
    if (!playlists.value.length) loadError.value = '热门歌单暂时没有加载出来，稍后再试试。';
  } catch {
    loadError.value = '推荐暂时无法加载，请检查网络后重试。';
  } finally {
    loading.value = false;
  }
}
function refreshPlaylists() {
  const count = Math.ceil(playlists.value.length / 12);
  if (count > 1) page.value = (page.value + 1) % count;
  else void loadHome();
}
function artistNames(song: any) {
  return (song.ar || song.artists || []).map((a: any) => a.name).join(' / ');
}
function openPlaylist(item: any) {
  navigateToMusicList(router, {
    id: item.id,
    type: 'playlist',
    name: item.name,
    listInfo: { ...item, coverImgUrl: item.picUrl }
  });
}
function openAlbum(item: any) {
  navigateToMusicList(router, {
    id: item.id,
    type: 'album',
    name: item.name,
    listInfo: { ...item, coverImgUrl: item.picUrl }
  });
}
function openDaily() {
  if (!dailySongs.value.length) {
    void router.push('/history');
    return;
  }
  recommend.dailyRecommendSongs = dailySongs.value;
  navigateToMusicList(router, { type: 'dailyRecommend', name: '为你推荐' });
}
function playSong(song: SongResult, queue: SongResult[]) {
  player.prepareSongPlayback(song, queue);
}
function playSongs(queue: SongResult[]) {
  if (queue[0]) playSong(queue[0], queue);
}
onMounted(() => void loadHome());
</script>
<style scoped>
.tingyu-home {
  height: 100%;
  background: #fff;
  color: #242932;
}
.tingyu-home-content {
  max-width: 1390px;
  margin: 0 auto;
  padding: 0 34px 108px;
}
.home-tabs {
  height: 66px;
  display: flex;
  align-items: center;
  gap: 29px;
  margin-bottom: 16px;
  border-bottom: 1px solid #f0f1f4;
}
.home-tabs button {
  height: 100%;
  position: relative;
  background: none;
  border: 0;
  font-size: 13px;
  color: #8d94a0;
  cursor: pointer;
  white-space: nowrap;
}
.home-tabs button:hover {
  color: #e75369;
}
.home-tabs .selected {
  font-size: 18px;
  font-weight: 650;
  color: #252a33;
}
.home-tabs .selected:after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 3px;
  border-radius: 3px;
  background: #e75369;
}
.home-tabs > span {
  margin-left: auto;
  font-size: 10px;
  color: #a0a6b0;
  white-space: nowrap;
}
.feature-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 16px;
}
.feature {
  position: relative;
  min-width: 0;
  aspect-ratio: 1.18;
  border-radius: 10px;
  overflow: hidden;
  border: 0;
  background: #49685b;
  text-align: left;
  color: white;
  cursor: pointer;
  isolation: isolate;
  transition: transform 0.2s;
}
.feature:hover {
  transform: translateY(-3px);
}
.feature img {
  position: absolute;
  width: 100%;
  height: 100%;
  object-fit: cover;
  inset: 0;
  z-index: -2;
  transition: transform 0.4s;
}
.feature:hover img {
  transform: scale(1.04);
}
.feature-shade {
  position: absolute;
  inset: 0;
  z-index: -1;
  background: linear-gradient(180deg, #00000018 0%, #00000012 35%, #000000b0 100%);
}
.daily .feature-shade {
  background: linear-gradient(155deg, #284c4c90, #0b4539cc);
}
.feature-top {
  position: absolute;
  top: 14px;
  left: 13px;
  right: 10px;
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  font-weight: 650;
  letter-spacing: 0.3px;
  text-shadow: 0 1px 8px #0003;
}
.feature-top i {
  font-size: 16px;
}
.calendar-day {
  font-size: 58px;
  font-weight: 600;
  position: absolute;
  top: 22px;
  left: 16px;
  line-height: 1.5;
  letter-spacing: -3px;
  font-family: system-ui, sans-serif;
}
.feature-bottom {
  position: absolute;
  bottom: 14px;
  left: 13px;
  right: 12px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding-right: 15px;
}
.feature-bottom > span {
  font-size: 12px;
  font-weight: 550;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.feature-bottom small {
  font-size: 9px;
  color: #fffc;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.feature-play {
  position: absolute;
  right: 12px;
  bottom: 12px;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: #ffffff29;
  backdrop-filter: blur(10px);
  opacity: 0;
  transition: opacity 0.2s;
}
.feature:hover .feature-play {
  opacity: 1;
}
.home-section {
  margin-top: 32px;
}
.home-section > header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 17px;
}
.section-title {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 17px;
  font-weight: 650;
  color: inherit;
  border: 0;
  background: none;
  padding: 0;
  letter-spacing: 0.2px;
}
.section-title:is(button) {
  cursor: pointer;
}
.section-title i {
  font-size: 20px;
  color: #818895;
}
.refresh,
.play-all {
  border: 0;
  background: none;
  color: #9299a5;
  font-size: 12px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 5px;
}
.refresh {
  font-size: 19px;
}
.refresh:hover {
  color: #e75369;
}
.play-all i {
  font-size: 16px;
}
.playlist-grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 22px 18px;
}
.playlist-card {
  min-width: 0;
}
.playlist-cover {
  aspect-ratio: 1;
  position: relative;
  border-radius: 9px;
  overflow: hidden;
  background: #f3f4f6;
}
.cover-link {
  display: block;
  width: 100%;
  height: 100%;
  border: 0;
  padding: 0;
  cursor: pointer;
  background: none;
}
.cover-link img {
  height: 100%;
  width: 100%;
  object-fit: cover;
  transition: transform 0.4s;
}
.cover-link:hover img {
  transform: scale(1.05);
}
.play-count {
  display: flex;
  align-items: center;
  gap: 3px;
  position: absolute;
  right: 7px;
  top: 7px;
  color: white;
  font-size: 10px;
  font-weight: 550;
  text-shadow: 0 1px 4px #000a;
  background: linear-gradient(90deg, #0000, #0003);
  border-radius: 4px;
  padding: 2px 4px;
}
.hover-play {
  position: absolute;
  bottom: 10px;
  right: 10px;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: #fff;
  color: #e75369;
  font-size: 22px;
  opacity: 0;
  transform: translateY(4px);
  transition:
    opacity 0.2s,
    transform 0.2s;
  box-shadow: 0 3px 12px #0003;
}
.cover-link:hover .hover-play {
  opacity: 1;
  transform: none;
}
.save-playlist {
  position: absolute;
  left: 7px;
  bottom: 8px;
  background: #0004;
  backdrop-filter: blur(6px);
  color: white;
  border: 0;
  border-radius: 7px;
  width: 26px;
  height: 26px;
  display: grid;
  place-items: center;
  font-size: 14px;
  cursor: pointer;
  opacity: 0;
  transition: opacity 0.15s;
}
.playlist-cover:hover .save-playlist,
.save-playlist.saved,
.save-playlist:focus-visible {
  opacity: 1;
}
.save-playlist.saved {
  background: #e75369;
}
.playlist-name {
  background: none;
  border: 0;
  text-align: left;
  margin-top: 9px;
  font-size: 12px;
  line-height: 1.7;
  font-weight: 450;
  color: inherit;
  cursor: pointer;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  padding: 0;
}
.playlist-name:hover {
  color: #e75369;
}
.playlist-placeholder {
  aspect-ratio: 1;
  border-radius: 9px;
}
.text-placeholder {
  height: 12px;
  width: 80%;
  margin-top: 12px;
  border-radius: 4px;
}
.song-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px 24px;
}
.song-row {
  display: flex;
  align-items: center;
  gap: 9px;
  border: 0;
  border-radius: 8px;
  background: none;
  color: inherit;
  text-align: left;
  padding: 6px;
  min-width: 0;
  cursor: pointer;
}
.song-row:hover {
  background: #f5f7f9;
}
.song-index {
  font-size: 10px;
  color: #acb3bf;
  width: 17px;
  flex-shrink: 0;
}
.song-cover {
  width: 47px;
  height: 47px;
  position: relative;
  flex-shrink: 0;
}
.song-cover img {
  width: 100%;
  height: 100%;
  border-radius: 7px;
  object-fit: cover;
}
.song-cover i {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  color: white;
  background: #0003;
  border-radius: 7px;
  opacity: 0;
  font-size: 20px;
}
.song-row:hover .song-cover i {
  opacity: 1;
}
.song-copy {
  min-width: 0;
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 7px;
}
.song-copy strong {
  font-size: 12px;
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.song-copy small {
  font-size: 10px;
  color: #9ba2ae;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.song-end {
  font-size: 17px;
  color: #b2b8c3;
  opacity: 0;
}
.song-row:hover .song-end {
  opacity: 1;
}
.artist-grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 30px;
  padding-top: 6px;
}
.artist-grid button {
  background: none;
  border: 0;
  display: flex;
  align-items: center;
  flex-direction: column;
  gap: 13px;
  font-size: 12px;
  color: inherit;
  cursor: pointer;
}
.artist-grid img {
  width: 74px;
  height: 74px;
  border-radius: 50%;
  object-fit: cover;
}
.section-note {
  font-size: 10px;
  color: #a0a6b1;
}
.home-footer {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  margin-top: 45px;
  padding-top: 24px;
  border-top: 1px solid #f0f2f5;
  color: #b1b7c1;
  font-size: 12px;
}
.home-footer img {
  width: 19px;
  height: 19px;
  border-radius: 6px;
  opacity: 0.55;
}
.home-footer small {
  font-size: 10px;
  letter-spacing: 1px;
}
.footer-line {
  height: 10px;
  width: 1px;
  background: #e4e7ed;
  margin: 0 3px;
}
.home-error {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 16px;
  border-radius: 8px;
  padding: 12px 16px;
  font-size: 12px;
  background: #f5f7f9;
  color: #737e8e;
}
.home-error button {
  color: #e75369;
  border: 0;
  background: none;
  cursor: pointer;
}
.dark .tingyu-home {
  background: #11141b;
  color: #dce0e9;
}
.dark .home-tabs {
  border-color: #252935;
}
.dark .home-tabs .selected {
  color: #edf0f6;
}
.dark .home-tabs button {
  color: #7b8394;
}
.dark .home-tabs > span {
  color: #535d70;
}
.dark .playlist-cover {
  background: #242936;
}
.dark .song-row:hover {
  background: #1b202b;
}
.dark .song-copy small {
  color: #747f94;
}
.dark .home-footer {
  border-color: #242936;
  color: #535e72;
}
.dark .footer-line {
  background: #333947;
}
.dark .home-error {
  background: #1d2330;
}
@media (min-width: 1600px) {
  .feature {
    aspect-ratio: 1.2;
  }
  .feature-bottom > span {
    font-size: 14px;
  }
  .playlist-name {
    font-size: 13px;
  }
}
@media (max-width: 1100px) {
  .tingyu-home-content {
    padding-left: 26px;
    padding-right: 26px;
  }
  .feature-grid {
    gap: 12px;
  }
  .calendar-day {
    font-size: 46px;
    top: 24px;
  }
  .feature-top {
    font-size: 10px;
  }
  .feature-bottom small {
    display: none;
  }
  .playlist-grid {
    gap: 18px 14px;
  }
  .song-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .home-tabs {
    gap: 22px;
  }
  .artist-grid {
    gap: 12px;
  }
  .artist-grid img {
    width: 62px;
    height: 62px;
  }
}
@media (max-width: 600px) {
  .tingyu-home-content {
    padding: 0 17px 100px;
  }
  .home-tabs {
    height: 54px;
    gap: 22px;
    margin-bottom: 17px;
  }
  .home-tabs button {
    font-size: 12px;
  }
  .home-tabs .selected {
    font-size: 16px;
  }
  .home-tabs > span {
    display: none;
  }
  .feature-grid {
    display: flex;
    overflow: auto;
    scroll-snap-type: x mandatory;
    margin-right: -17px;
    padding-right: 17px;
    scrollbar-width: none;
  }
  .feature {
    width: 136px;
    flex: 0 0 136px;
    height: 153px;
    scroll-snap-align: start;
  }
  .feature-bottom small {
    display: block;
    font-size: 8px;
  }
  .calendar-day {
    font-size: 53px;
  }
  .feature-top {
    font-size: 11px;
  }
  .home-section {
    margin-top: 28px;
  }
  .section-title {
    font-size: 16px;
  }
  .playlist-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 17px 11px;
  }
  .playlist-card:nth-child(n + 7) {
    display: none;
  }
  .playlist-name {
    font-size: 11px;
    line-height: 1.6;
  }
  .play-count {
    font-size: 8px;
    top: 4px;
    right: 3px;
    padding: 1px 2px;
  }
  .save-playlist {
    opacity: 1;
    width: 23px;
    height: 23px;
    font-size: 12px;
    left: 5px;
    bottom: 5px;
  }
  .song-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 7px;
  }
  .song-row:nth-child(n + 6) {
    display: none;
  }
  .song-copy strong {
    font-size: 13px;
  }
  .song-copy small {
    font-size: 11px;
  }
  .song-cover {
    width: 46px;
    height: 46px;
  }
  .song-end {
    opacity: 1;
  }
  .artist-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 22px 12px;
  }
  .section-note {
    display: none;
  }
  .artist-grid img {
    width: 66px;
    height: 66px;
  }
  .home-footer {
    margin-top: 32px;
  }
}
</style>
