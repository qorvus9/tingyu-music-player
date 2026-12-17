<template>
  <aside class="tingyu-sidebar" aria-label="主导航">
    <n-scrollbar class="tingyu-sidebar-scroll" :size="4" aria-label="导航滚动区域">
      <div class="tingyu-side-heading">发现音乐</div>
      <nav>
        <router-link
          v-for="item in discovery"
          :key="item.path"
          :to="item.path"
          class="tingyu-side-link"
          :class="{ active: active(item.path) }"
          :aria-current="active(item.path) ? 'page' : undefined"
          ><TingyuIcon :name="item.symbol" /><span>{{ item.name }}</span
          ><i v-if="item.path === '/'" class="ri-sparkling-2-line tingyu-nav-spark"
        /></router-link>
      </nav>
      <div class="tingyu-side-divider" />
      <div class="tingyu-side-heading">我的音乐</div>
      <nav>
        <router-link
          v-for="item in library"
          :key="item.path"
          :to="item.path"
          class="tingyu-side-link"
          :class="{ active: active(item.path) }"
          :aria-current="active(item.path) ? 'page' : undefined"
          ><TingyuIcon :name="item.symbol" /><span>{{ item.name }}</span
          ><small v-if="item.path === '/favorite' && player.favoriteList.length">{{
            player.favoriteList.length
          }}</small></router-link
        >
      </nav>
      <div class="tingyu-side-divider" />
      <div class="tingyu-side-heading tingyu-saved-heading">
        <span>收藏的歌单</span><span>{{ saved.length || '' }}</span>
      </div>
      <div v-if="!saved.length" class="tingyu-saved-empty">
        <i class="ri-play-list-line" /><span>遇到喜欢的歌单<br />点一下收藏，留在这里</span>
      </div>
      <button
        v-for="item in saved"
        :key="item.id"
        class="tingyu-saved-link"
        :class="{
          active: String(route.params.id) === String(item.id) && route.query.type === 'playlist'
        }"
        @click="openPlaylist(item)"
      >
        <img v-if="item.picUrl" :src="getImgUrl(item.picUrl, '80y80')" alt="" /><i
          v-else
          class="ri-play-list-line"
        /><span>{{ item.name }}</span>
      </button>
    </n-scrollbar>
    <div class="tingyu-side-footer">
      <button @click="router.push('/set')"><i class="ri-settings-3-line" /><span>设置</span></button
      ><span class="tingyu-footnote">留一点时间给音乐</span>
    </div>
  </aside>
</template>
<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router';
import { navigationTarget } from '@/router/navigation';
import TingyuIcon from '@/components/common/TingyuIcon.vue';
import { usePlayerStore } from '@/store/modules/player';
import { useSavedPlaylists, type SavedPlaylist } from '@/composables/useSavedPlaylists';
import { navigateToMusicList } from '@/components/common/MusicListNavigator';
import { getImgUrl } from '@/utils';
const route = useRoute(),
  router = useRouter(),
  player = usePlayerStore();
const { saved } = useSavedPlaylists();
const discovery = [
  { path: '/', symbol: 'home', name: '为你推荐', icon: 'ri-home-5-line', filled: 'ri-home-5-fill' },
  {
    path: '/list',
    symbol: 'list',
    name: '精选歌单',
    icon: 'ri-play-list-line',
    filled: 'ri-play-list-fill'
  },
  {
    path: '/toplist',
    symbol: 'chart',
    name: '排行榜',
    icon: 'ri-bar-chart-line',
    filled: 'ri-bar-chart-fill'
  },
  {
    path: '/album',
    symbol: 'disc',
    name: '新碟上架',
    icon: 'ri-disc-line',
    filled: 'ri-disc-fill'
  },
  {
    path: '/search',
    symbol: 'search',
    name: '搜索发现',
    icon: 'ri-search-line',
    filled: 'ri-search-fill'
  }
];
const library = [
  {
    path: '/favorite',
    symbol: 'heart',
    name: '我喜欢的音乐',
    icon: 'ri-heart-3-line',
    filled: 'ri-heart-3-fill'
  },
  {
    path: '/recent',
    symbol: 'history',
    name: '最近播放',
    icon: 'ri-history-line',
    filled: 'ri-history-fill'
  }
];
function active(path: string) {
  const current = navigationTarget.value?.path || route.path;
  return path === '/'
    ? current === '/'
    : current === path || (path === '/search' && current === '/search-result');
}
function openPlaylist(item: SavedPlaylist) {
  navigateToMusicList(router, {
    id: item.id,
    type: 'playlist',
    name: item.name,
    listInfo: { ...item, coverImgUrl: item.picUrl }
  });
}
</script>
<style scoped>
.tingyu-sidebar {
  width: 208px;
  flex: 0 0 208px;
  height: 100%;
  display: flex;
  flex-direction: column;
  background: #f6f7f9;
  color: #606776;
  border-right: 1px solid #eef0f3;
  padding: 20px 14px 0;
  box-sizing: border-box;
}
.tingyu-sidebar-scroll {
  flex: 1;
  min-height: 0;
  overflow: hidden;
}
.tingyu-side-heading {
  font-size: 10px;
  letter-spacing: 1.4px;
  font-weight: 600;
  color: #a0a6b1;
  padding: 6px 13px 12px;
}
.tingyu-side-link {
  display: flex;
  align-items: center;
  gap: 12px;
  height: 41px;
  padding: 0 13px;
  border-radius: 8px;
  margin-bottom: 4px;
  text-decoration: none;
  font-size: 13px;
  font-weight: 450;
  color: inherit;
  transition:
    background 0.15s,
    color 0.15s;
}
.tingyu-side-link > i {
  font-size: 18px;
  color: #9299a5;
  line-height: 1;
}
.tingyu-side-link:hover,
.tingyu-saved-link:hover {
  background: #eaeef2;
  color: #2e3945;
}
.tingyu-side-link.active {
  background: #e75369;
  color: white;
  font-weight: 600;
  box-shadow: 0 3px 10px #e7536914;
}
.tingyu-side-link.active > i {
  color: white;
}
.tingyu-side-link .tingyu-nav-spark {
  margin-left: auto;
  font-size: 13px;
  opacity: 0.7;
}
.tingyu-side-link small {
  margin-left: auto;
  color: #a5acb7;
  font-size: 10px;
}
.tingyu-side-divider {
  height: 1px;
  margin: 18px 12px;
  background: #e4e7ed;
}
.tingyu-saved-heading {
  display: flex;
  justify-content: space-between;
}
.tingyu-saved-empty {
  padding: 8px 12px 18px;
  display: flex;
  align-items: flex-start;
  gap: 10px;
  color: #a0a7b2;
  font-size: 11px;
  line-height: 1.9;
}
.tingyu-saved-empty i {
  font-size: 17px;
  padding-top: 2px;
}
.tingyu-saved-link {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 7px 10px;
  width: 100%;
  border-radius: 8px;
  color: inherit;
  text-align: left;
  background: none;
  border: none;
  cursor: pointer;
  min-height: 46px;
}
.tingyu-saved-link img {
  width: 31px;
  height: 31px;
  border-radius: 6px;
  object-fit: cover;
  flex-shrink: 0;
}
.tingyu-saved-link span {
  font-size: 11px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  line-height: 1.6;
}
.tingyu-saved-link.active {
  color: #e75369;
  background: #e7536912;
}
.tingyu-side-footer {
  padding: 18px 10px 16px;
  display: flex;
  flex-direction: column;
  gap: 18px;
  flex-shrink: 0;
}
.tingyu-side-footer button {
  display: flex;
  align-items: center;
  gap: 10px;
  border: 0;
  background: none;
  color: inherit;
  font-size: 12px;
  cursor: pointer;
  align-self: flex-start;
}
.tingyu-side-footer i {
  font-size: 17px;
}
.tingyu-footnote {
  font-size: 10px;
  letter-spacing: 1px;
  color: #b2b7c1;
}
.dark .tingyu-sidebar {
  background: #202128;
  border-color: #242731;
  color: #b0b5c1;
}
.dark .tingyu-side-heading {
  color: #606776;
}
.dark .tingyu-side-link > i {
  color: #7d8596;
}
.dark .tingyu-side-link:hover,
.dark .tingyu-saved-link:hover {
  background: #242833;
  color: #e1e5ec;
}
.dark .tingyu-side-link.active {
  background: #e75369;
  color: white;
}
.dark .tingyu-side-link.active > i {
  color: white;
}
.dark .tingyu-side-divider {
  background: #292d38;
}
.dark .tingyu-saved-empty {
  color: #626a7c;
}
.dark .tingyu-footnote {
  color: #4f5668;
}
@media (max-width: 1100px) {
  .tingyu-sidebar {
    width: 188px;
    flex-basis: 188px;
  }
}
</style>
