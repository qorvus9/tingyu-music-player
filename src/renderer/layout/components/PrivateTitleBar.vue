<template>
  <header class="tingyu-titlebar" :class="{ 'is-desktop': desktop }" @dblclick="onTitlebarDoubleClick">
    <router-link to="/" class="tingyu-brand" @dblclick.stop>
      <img :src="'/alger/icon-192.png?v=1.3.0'" alt="听屿" /><strong>听屿</strong
      ><span>安静听歌</span>
    </router-link>
    <div class="tingyu-header-main">
      <nav class="tingyu-history" aria-label="页面历史">
        <button title="返回" aria-label="返回" @click="router.back()">
          <i class="ri-arrow-left-s-line" />
        </button>
        <button title="前进" aria-label="前进" @click="router.forward()">
          <i class="ri-arrow-right-s-line" />
        </button>
      </nav>
      <form ref="searchForm" class="tingyu-search" role="search" @dblclick.stop @submit.prevent="search()">
        <i class="ri-search-line" /><input
          ref="searchInput"
          v-model="keyword"
          :aria-expanded="historyOpen"
          aria-controls="tingyu-search-history"
          @focus="openHistory"
          @click="openHistory"
          @keydown.esc.stop="historyOpen = false"
          aria-label="搜索音乐"
          placeholder="搜索歌曲、歌手、专辑"
          type="search"
          @keydown.enter="onSearchEnter"
        />
        <button class="tingyu-search-submit" type="submit" aria-label="搜索" title="搜索">
          <i class="ri-arrow-right-line" />
        </button>
      </form>
      <div class="tingyu-header-space" />
      <n-dropdown :options="accountOptions" trigger="click" @select="accountAction"
        ><button
          class="tingyu-account-button"
          :title="(privateAccount?.name || '') + ' · ' + accountSync"
          aria-label="账号"
        >
          <i class="ri-user-3-line" /><span>{{ privateAccount?.name || '账号' }}</span>
        </button></n-dropdown
      >
      <button
        class="tingyu-icon-btn"
        :title="settings.theme === 'dark' ? '切换浅色' : '切换深色'"
        aria-label="切换主题"
        @click="settings.toggleTheme()"
      >
        <i :class="settings.theme === 'dark' ? 'ri-sun-line' : 'ri-moon-line'" />
      </button>
      <button class="tingyu-icon-btn" title="设置" aria-label="设置" @click="router.push('/set')">
        <i class="ri-settings-3-line" />
      </button>
      <n-dropdown :options="menuOptions" trigger="click" @select="selectMenu"
        ><button class="tingyu-icon-btn" title="更多" aria-label="更多">
          <i class="ri-more-line" /></button
      ></n-dropdown>
      <template v-if="desktop">
        <div class="tingyu-window-divider" />
        <button
          class="tingyu-window-btn"
          aria-label="最小化"
          title="最小化"
          @click="windowAction('minimize')"
        >
          <i class="ri-subtract-line" />
        </button>
        <button
          class="tingyu-window-btn"
          :aria-label="maximized ? '还原' : '最大化'"
          :title="maximized ? '还原' : '最大化'"
          @click="toggleMaximize"
        >
          <i :class="maximized ? 'ri-checkbox-multiple-blank-line' : 'ri-checkbox-blank-line'" />
        </button>
        <button
          class="tingyu-window-btn tingyu-close"
          aria-label="关闭到托盘"
          title="关闭到托盘"
          @click="windowAction('close')"
        >
          <i class="ri-close-line" />
        </button>
      </template>
    </div>
  </header>
  <Teleport to="body">
    <section
      v-if="historyOpen"
      id="tingyu-search-history"
      ref="historyPanel"
      class="tingyu-search-history"
      :style="historyPosition"
      aria-label="搜索历史"
      @keydown.esc.stop="historyOpen = false"
    >
      <div class="tingyu-history-heading">
        <h2>搜索历史</h2>
        <button
          v-if="searchHistory.length"
          type="button"
          class="tingyu-history-clear"
          aria-label="清空搜索历史"
          title="清空搜索历史"
          @click="clearSearchHistory"
        >
          <i class="ri-delete-bin-line" /></button
        ><button
          type="button"
          class="tingyu-history-dismiss"
          aria-label="关闭搜索历史"
          @click="historyOpen = false"
        >
          <i class="ri-close-line" />
        </button>
      </div>
      <div v-if="searchHistory.length" class="tingyu-history-tags">
        <div v-for="item in searchHistory" :key="item.keyword" class="tingyu-history-tag">
          <button
            type="button"
            class="tingyu-history-word"
            :title="item.keyword"
            @click="chooseHistory(item.keyword, item.type)"
          >
            {{ item.keyword }}
          </button>
          <button
            type="button"
            class="tingyu-history-remove"
            :aria-label="'删除搜索历史：' + item.keyword"
            @click="removeSearchHistory(item)"
          >
            <i class="ri-close-line" />
          </button>
        </div>
      </div>
      <p v-else class="tingyu-history-empty">还没有搜索记录，搜过的歌曲和歌手会留在这里</p>
      <p class="tingyu-history-local">仅保存在这台设备</p>
    </section>
  </Teleport>
  <n-modal
    v-model:show="showImport"
    preset="card"
    title="导入原有音乐数据"
    style="width: min(430px, 90vw); border-radius: 14px"
  >
    <p style="line-height: 1.9">
      这台设备上有升级前的收藏、歌单或历史。要将这些数据导入当前账号吗？其他账号的数据不会合并。
    </p>
    <div style="display: flex; gap: 12px; justify-content: flex-end; margin-top: 24px">
      <n-button @click="showImport = false">稍后</n-button
      ><n-button type="primary" @click="importLegacyLibrary">导入当前账号</n-button>
    </div>
  </n-modal>
  <n-modal
    v-model:show="showAbout"
    preset="card"
    title="关于听屿"
    style="width: min(440px, 90vw); border-radius: 20px"
  >
    <div class="tingyu-about">
      <img :src="'/alger/icon-192.png?v=1.3.0'" alt="" />
      <h2>听屿</h2>
      <p>留一座小岛，安静听歌。</p>
      <p class="tingyu-credit">
        听屿音乐播放器<br />播放与歌词由你的
        ChKSz 接口提供
      </p>
      <a
        href="https://github.com/algerkong/AlgerMusicPlayer"
        target="_blank"
        rel="noopener noreferrer"
        >查看原项目与开源许可 ↗</a
      >
    </div>
  </n-modal>
</template>
<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  privateAccount,
  accountSync,
  legacyImportAvailable,
  syncPrivateLibrary,
  importLegacyLibrary,
  logoutPrivateAccount
} from '@/services/privateAccount';
import { useSearchHistory } from '@/composables/useSearchHistory';
import { searchResubmit } from '@/router/navigation';
import { useSettingsStore } from '@/store/modules/settings';
const settings = useSettingsStore(),
  router = useRouter(),
  route = useRoute();
const bridge = (window as any).tingyuDesktop;
const desktop = Boolean(bridge),
  maximized = ref(false),
  keyword = ref(String(route.query.keyword || '')),
  showAbout = ref(false);
watch(
  () => route.query.keyword,
  (value) => {
    keyword.value = String(value || '');
  }
);
const {
  searchHistory,
  saveSearchHistory,
  clearSearchHistory,
  removeSearchHistory,
  refreshSearchHistory
} = useSearchHistory();
const historyOpen = ref(false),
  searchForm = ref<HTMLFormElement>(),
  searchInput = ref<HTMLInputElement>(),
  historyPanel = ref<HTMLElement>();
const historyPosition = ref({ left: '0px', top: '60px', width: '640px' });
function positionHistory() {
  const form = searchForm.value?.getBoundingClientRect();
  if (!form) return;
  const sidebar = document.querySelector('.tingyu-sidebar')?.getBoundingClientRect();
  const left = Math.max(12, sidebar ? sidebar.right + 24 : form.left);
  historyPosition.value = {
    left: left + 'px',
    top: form.bottom + 12 + 'px',
    width: Math.max(0, Math.min(720, innerWidth - left - 24)) + 'px'
  };
}
function openHistory() {
  refreshSearchHistory();
  positionHistory();
  historyOpen.value = true;
}
function closeHistoryOutside(event: PointerEvent) {
  const target = event.target as Node;
  if (!searchForm.value?.contains(target) && !historyPanel.value?.contains(target))
    historyOpen.value = false;
}
function closeHistoryOnFocus(event: FocusEvent) {
  const target = event.target as Node;
  if (!searchForm.value?.contains(target) && !historyPanel.value?.contains(target))
    historyOpen.value = false;
}
function chooseHistory(value: string, type: number) {
  keyword.value = value;
  search(type);
}
watch(
  () => route.fullPath,
  () => {
    historyOpen.value = false;
  }
);
function onSearchEnter(event: KeyboardEvent) {
  event.preventDefault();
  if (event.isComposing || event.keyCode === 229) return;
  search();
}
function search(type = 1) {
  const value = keyword.value.trim();
  if (!value) return;
  saveSearchHistory(value, type);
  historyOpen.value = false;
  if (
    route.path === '/search-result' &&
    route.query.keyword === value &&
    String(route.query.type || '1') === String(type)
  ) {
    ++searchResubmit.value;
  } else void router.push({ path: '/search-result', query: { keyword: value, type } });
}
function windowAction(action: string) {
  if (bridge) void bridge.action(action);
}
function onTitlebarDoubleClick(event: MouseEvent) {
  const target = event.target;
  if (!(target instanceof Element) || target.closest('input, textarea, select, button, a, form, [role="button"], [contenteditable="true"]')) return;
  toggleMaximize();
}
function toggleMaximize() {
  windowAction('maximize');
}
const accountOptions = computed(() => [
  { label: '同步状态：' + accountSync.value, key: 'status', disabled: true },
  { label: '立即同步', key: 'sync' },
  ...(legacyImportAvailable.value ? [{ label: '导入此设备原有收藏与历史…', key: 'import' }] : []),
  { type: 'divider', key: 'divider' },
  { label: '退出登录', key: 'logout' }
]);
function accountAction(action: string) {
  if (action === 'sync') void syncPrivateLibrary();
  else if (action === 'logout') void logoutPrivateAccount().catch(() => { accountSync.value = '退出失败，请检查网络后重试'; });
  else if (action === 'import') showImport.value = true;
}
const showImport = ref(legacyImportAvailable.value);
const menuOptions = computed(() => [
  ...(desktop
    ? [
        { label: '音乐站地址…', key: 'server' },
        { label: '重新加载', key: 'reload' },
        { label: '检查更新…', key: 'updates' }
      ]
    : []),
  { label: '关于听屿', key: 'about' },
  ...(desktop
    ? [
        { type: 'divider', key: 'divider' },
        { label: '退出听屿', key: 'quit' }
      ]
    : [])
]);
function selectMenu(key: string) {
  if (key === 'about') showAbout.value = true;
  else windowAction(key);
}
let removeState: (() => void) | undefined;
onMounted(() => {
  document.addEventListener('pointerdown', closeHistoryOutside);
  document.addEventListener('focusin', closeHistoryOnFocus);
  window.addEventListener('resize', positionHistory);
  if (bridge) {
    bridge.state().then((s: any) => {
      maximized.value = s.maximized;
    });
    removeState = bridge.onState((s: any) => {
      maximized.value = s.maximized;
    });
  }
});
onUnmounted(() => {
  removeState?.();
  document.removeEventListener('pointerdown', closeHistoryOutside);
  document.removeEventListener('focusin', closeHistoryOnFocus);
  window.removeEventListener('resize', positionHistory);
});
</script>
<style scoped>
.tingyu-titlebar {
  height: 68px;
  min-height: 68px;
  display: flex;
  align-items: center;
  background: #fff;
  color: #252b33;
  user-select: none;
  border-bottom: 0;
  z-index: 11000;
  position: relative;
  flex-shrink: 0;
}
.tingyu-titlebar.is-desktop {
  -webkit-app-region: drag;
}
.tingyu-titlebar button,
.tingyu-titlebar a,
.tingyu-titlebar form {
  -webkit-app-region: no-drag;
}
.tingyu-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 208px;
  flex-shrink: 0;
  padding-left: 24px;
  text-decoration: none;
  color: inherit;
}
.tingyu-brand img {
  width: 33px;
  height: 33px;
  border-radius: 10px;
}
.tingyu-brand strong {
  font-size: 23px;
  font-weight: 750;
  letter-spacing: 3px;
  white-space: nowrap;
}
.tingyu-brand span {
  font-size: 10px;
  color: #9ba3ae;
  border-left: 1px solid #dfe3e8;
  padding-left: 10px;
  letter-spacing: 1px;
  white-space: nowrap;
}
.tingyu-header-main {
  display: flex;
  align-items: center;
  gap: 6px;
  flex: 1;
  min-width: 0;
  padding: 0 12px 0 24px;
}
.tingyu-history {
  display: flex;
  gap: 3px;
  margin-right: 12px;
}
.tingyu-history button,
.tingyu-icon-btn,
.tingyu-window-btn {
  border: none;
  background: transparent;
  color: #818894;
  display: grid;
  place-items: center;
  cursor: pointer;
  border-radius: 8px;
  flex-shrink: 0;
  width: 32px;
  height: 32px;
  font-size: 18px;
  transition:
    background 0.15s,
    color 0.15s;
}
.tingyu-history button:hover,
.tingyu-icon-btn:hover,
.tingyu-window-btn:hover {
  background: #f0f2f5;
  color: #252b33;
}
.tingyu-search {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 300px;
  max-width: 40vw;
  height: 35px;
  border: 1px solid #eceff3;
  background: #f6f7f9;
  border-radius: 10px;
  padding: 0 12px;
  color: #9097a3;
}
.tingyu-search:focus-within {
  border-color: #fa3658;
  box-shadow: 0 0 0 2px #fa365814;
  background: #fff;
}
.tingyu-search input {
  background: none;
  border: 0;
  outline: none;
  min-width: 0;
  width: 100%;
  font: 13px system-ui;
  color: inherit;
}
.tingyu-search input::placeholder {
  color: #979eaa;
}
.tingyu-search-submit {
  border: 0;
  background: none;
  color: inherit;
  width: 26px;
  height: 26px;
  flex-shrink: 0;
  cursor: pointer;
  border-radius: 6px;
}
.tingyu-search-submit:hover {
  color: #fa3658;
  background: #fa365810;
}
.tingyu-header-space {
  flex: 1;
  min-width: 10px;
}
.tingyu-window-divider {
  height: 16px;
  border-left: 1px solid #e5e8ed;
  margin: 0 5px;
}
.tingyu-window-btn {
  width: 32px;
  font-size: 16px;
  border-radius: 6px;
}
.tingyu-close:hover {
  background: #ed4d5d;
  color: white;
}
.tingyu-about {
  text-align: center;
  padding: 10px 8px 20px;
}
.tingyu-about img {
  width: 76px;
  height: 76px;
  border-radius: 22px;
  margin: 0 auto 18px;
}
.tingyu-about h2 {
  font-size: 25px;
  font-weight: 700;
  letter-spacing: 5px;
}
.tingyu-about p {
  line-height: 1.8;
  margin: 12px 0;
}
.tingyu-credit {
  font-size: 12px;
  opacity: 0.6;
}
.tingyu-about a {
  color: #fa3658;
  font-size: 12px;
}
.dark .tingyu-titlebar {
  background: #13151c;
  color: #e9ebef;
  border-color: #242630;
}
.dark .tingyu-brand span {
  color: #6c7281;
  border-color: #333641;
}
.dark .tingyu-search {
  background: #1d202a;
  border-color: #292c38;
  color: #b6bbc9;
}
.dark .tingyu-search:focus-within {
  border-color: #fa3658;
}
.dark .tingyu-search-hint {
  border-color: #363946;
}
.dark .tingyu-titlebar button:hover {
  background: #272a35;
  color: white;
}
.dark .tingyu-titlebar .tingyu-close:hover {
  background: #d84457;
}
.dark .tingyu-window-divider {
  border-color: #333641;
}
@media (max-width: 1100px) {
  .tingyu-brand span {
    display: none;
  }
  .tingyu-brand {
    width: 188px;
  }
  .tingyu-header-main {
    padding-left: 12px;
  }
  .tingyu-search {
    width: 260px;
  }
  .tingyu-search-hint {
    display: none;
  }
}
</style>

<style>
.tingyu-search-history {
  position: fixed;
  z-index: 11010;
  padding: 20px;
  max-height: min(420px, calc(100vh - 180px));
  overflow-y: auto;
  box-sizing: border-box;
  border-radius: 10px;
  background: #fff;
  color: #282b35;
  box-shadow: 0 8px 36px #15172724;
  -webkit-app-region: no-drag;
}
.dark .tingyu-search-history {
  background: #2c2c38;
  color: #eeeef3;
  box-shadow: 0 12px 40px #0004;
}
.tingyu-history-heading {
  display: flex;
  align-items: center;
  gap: 9px;
  margin-bottom: 14px;
}
.tingyu-history-heading h2 {
  margin: 0;
  font-size: 13px;
  font-weight: 650;
}
.tingyu-history-heading button {
  display: grid;
  place-items: center;
  width: 25px;
  height: 25px;
  background: none;
  border: 0;
  color: #93939e;
  cursor: pointer;
  border-radius: 5px;
}
.tingyu-history-heading button:hover {
  color: #fa3658;
  background: #fa365810;
}
.tingyu-history-dismiss {
  margin-left: auto;
}
.tingyu-history-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 9px;
}
.tingyu-history-tag {
  position: relative;
  display: flex;
  max-width: 100%;
}
.tingyu-history-word {
  display: block;
  max-width: 210px;
  padding: 5px 14px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  border-radius: 18px;
  border: 1px solid #e9e9ed;
  background: #f3f3f6;
  color: #62636e;
  font: 12px/1.4 system-ui;
  cursor: pointer;
}
.dark .tingyu-history-word {
  border-color: #474753;
  background: #3b3b47;
  color: #c6c6ce;
}
.tingyu-history-word:hover,
.tingyu-history-word:focus-visible {
  color: #fa3658;
  border-color: #fa365860;
}
.tingyu-history-remove {
  position: absolute;
  top: -5px;
  right: -4px;
  display: grid;
  place-items: center;
  width: 16px;
  height: 16px;
  padding: 0;
  border-radius: 50%;
  border: 0;
  background: #94949e;
  color: #fff;
  font-size: 11px;
  cursor: pointer;
  opacity: 0;
}
.tingyu-history-tag:hover .tingyu-history-remove,
.tingyu-history-tag:focus-within .tingyu-history-remove {
  opacity: 1;
}
.tingyu-history-remove:focus-visible {
  outline: 2px solid #fa3658;
  outline-offset: 2px;
}
.tingyu-history-empty {
  margin: 10px 0;
  color: #93939e;
  font-size: 12px;
  line-height: 1.8;
}
.tingyu-history-local {
  margin: 18px 0 0;
  color: #93939e;
  font-size: 11px;
}
@media (hover: none) {
  .tingyu-history-remove {
    opacity: 1;
  }
}
</style>

<style scoped>
.tingyu-account-button {
  -webkit-app-region: no-drag;
  display: flex;
  align-items: center;
  gap: 7px;
  max-width: 128px;
  border: 0;
  background: none;
  color: inherit;
  font-size: 12px;
  cursor: pointer;
  padding: 7px 9px;
  border-radius: 7px;
}
.tingyu-account-button span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.tingyu-account-button i {
  font-size: 17px;
}
.tingyu-account-button:hover {
  background: var(--ty-hover);
}
</style>
