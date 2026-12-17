<template>
  <div class="listening-catalog" :aria-busy="loading">
    <n-scrollbar ref="scrollbar" class="catalog-scroll" :size="5">
      <div class="catalog-content">
        <header class="catalog-heading">
          <div>
            <p class="catalog-eyebrow">
              {{ kind === 'toplist' ? '听见热爱' : kind === 'album' ? '发现新声音' : '音乐与生活' }}
            </p>
            <h1>{{ title }}</h1>
            <p class="catalog-description">{{ description }}</p>
          </div>
          <span class="catalog-heading-icon"
            ><i
              :class="
                kind === 'toplist'
                  ? 'ri-bar-chart-line'
                  : kind === 'album'
                    ? 'ri-disc-line'
                    : 'ri-play-list-line'
              "
          /></span>
        </header>
        <nav
          v-if="filters.length"
          class="catalog-filters"
          :aria-label="kind === 'album' ? '专辑地区' : '歌单分类'"
        >
          <button
            v-for="filter in filters"
            :key="filter.value"
            :class="{ selected: selected === filter.value }"
            :aria-pressed="selected === filter.value"
            @click="select(filter.value)"
          >
            {{ filter.name }}
          </button>
        </nav>
        <div class="catalog-section-heading">
          <h2>{{ sectionTitle }}</h2>
          <span v-if="items.length"
            >{{ items.length }} {{ kind === 'album' ? '张专辑' : '个歌单' }}</span
          ><span v-else-if="loading">正在发现好音乐</span>
        </div>
        <div
          v-if="loading && !items.length"
          class="catalog-grid"
          role="status"
          aria-label="正在加载音乐"
        >
          <div v-for="index in 12" :key="index" class="catalog-skeleton">
            <div class="catalog-skeleton-cover skeleton-shimmer" />
            <div class="catalog-skeleton-line skeleton-shimmer" />
            <div class="catalog-skeleton-line short skeleton-shimmer" />
          </div>
        </div>
        <div v-else-if="error && !items.length" class="catalog-state" role="alert">
          <i class="ri-cloud-off-line" />
          <h3>暂时没能加载出来</h3>
          <p>{{ error }}</p>
          <button @click="load()">重新加载</button>
        </div>
        <div v-else-if="!items.length" class="catalog-state">
          <i class="ri-disc-line" />
          <h3>这里暂时没有音乐</h3>
          <p>换个分类，发现另一种心情。</p>
        </div>
        <div v-else class="catalog-grid">
          <article v-for="(item, index) in items" :key="item.id" class="catalog-card">
            <div class="catalog-cover">
              <button
                class="catalog-open"
                :aria-label="'打开' + (kind === 'album' ? '专辑：' : '歌单：') + item.name"
                @click="open(item)"
              >
                <img
                  :src="getImgUrl(item.picUrl || item.coverImgUrl, '400y400')"
                  :alt="item.name"
                  loading="lazy"
                /><span v-if="kind === 'toplist'" class="catalog-rank">{{
                  String(index + 1).padStart(2, '0')
                }}</span
                ><span v-else-if="item.playCount" class="catalog-count"
                  ><i class="ri-headphone-line" />{{ formatNumber(item.playCount) }}</span
                ><span class="catalog-hover-play"><i class="ri-arrow-right-up-line" /></span>
              </button>
              <button
                v-if="kind !== 'album'"
                class="catalog-bookmark"
                :class="{ saved: has(item.id) }"
                :aria-label="(has(item.id) ? '取消收藏：' : '收藏：') + item.name"
                @click="toggle({ ...item, picUrl: item.picUrl || item.coverImgUrl })"
              >
                <i :class="has(item.id) ? 'ri-bookmark-fill' : 'ri-bookmark-line'" />
              </button>
            </div>
            <button class="catalog-name" @click="open(item)">{{ item.name }}</button>
            <p class="catalog-meta">{{ meta(item) }}</p>
          </article>
        </div>
        <footer v-if="items.length" class="catalog-footer">
          <p v-if="error" role="alert">{{ error }}</p>
          <button v-if="hasMore" :disabled="loading" @click="load(true)">
            <i :class="loading ? 'ri-loader-4-line' : 'ri-add-line'" />{{
              loading ? '正在加载' : error ? '重试加载更多' : '发现更多'
            }}</button
          ><span v-else>好音乐，值得慢慢听</span>
        </footer>
      </div>
    </n-scrollbar>
  </div>
</template>
<script setup lang="ts">
defineOptions({ name: 'ListeningCatalog' });
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import request from '@/utils/request';
import { getImgUrl, formatNumber } from '@/utils';
import { navigateToMusicList } from '@/components/common/MusicListNavigator';
import { useSavedPlaylists } from '@/composables/useSavedPlaylists';

const route = useRoute(),
  router = useRouter(),
  { has, toggle } = useSavedPlaylists();
const kind = computed(() =>
  route.path === '/album' ? 'album' : route.path === '/toplist' ? 'toplist' : 'list'
);
const title = computed(
  () => ({ list: '精选歌单', toplist: '排行榜', album: '新碟上架' })[kind.value]
);
const description = computed(
  () =>
    ({
      list: '为每一种心情，找到一张歌单。',
      toplist: '正在被听见的好音乐，都在这里。',
      album: '从一张新专辑，遇见下一个喜欢的声音。'
    })[kind.value]
);
const playlistFilters = [
  ['全部', '全部'],
  ['华语', '华语'],
  ['流行', '流行'],
  ['民谣', '民谣'],
  ['摇滚', '摇滚'],
  ['电子', '电子'],
  ['轻音乐', '轻音乐'],
  ['古风', '古风'],
  ['学习', '学习'],
  ['夜晚', '夜晚']
].map(([name, value]) => ({ name, value }));
const albumFilters = [
  ['全部', 'ALL'],
  ['华语', 'ZH'],
  ['欧美', 'EA'],
  ['韩国', 'KR'],
  ['日本', 'JP']
].map(([name, value]) => ({ name, value }));
const filters = computed(() =>
  kind.value === 'list' ? playlistFilters : kind.value === 'album' ? albumFilters : []
);
const selected = computed(() =>
  String(
    kind.value === 'album'
      ? route.query.area || 'ALL'
      : route.query.type === '每日推荐'
        ? '全部'
        : route.query.type || '全部'
  )
);
const sectionTitle = computed(() =>
  kind.value === 'toplist'
    ? '热门榜单'
    : kind.value === 'album'
      ? '最近发行'
      : selected.value === '全部'
        ? '为你精选'
        : selected.value + ' · 精选'
);
const items = ref<any[]>([]),
  loading = ref(false),
  error = ref(''),
  hasMore = ref(false),
  scrollbar = ref();
const snapshots = new Map<
  string,
  { items: any[]; offset: number; more: boolean; savedAt: number }
>();
let controller: AbortController | undefined;
let generation = 0,
  offset = 0;
function select(value: string) {
  void router.replace({
    path: route.path,
    query: { [kind.value === 'album' ? 'area' : 'type']: value }
  });
}
function meta(item: any) {
  return kind.value === 'album'
    ? (item.artists || [item.artist])
        .filter(Boolean)
        .map((a: any) => a.name)
        .join(' / ')
    : item.updateFrequency ||
        (item.creator?.nickname ? 'by ' + item.creator.nickname : item.copywriter || '精选歌单');
}
function open(item: any) {
  navigateToMusicList(router, {
    id: item.id,
    type: kind.value === 'album' ? 'album' : 'playlist',
    name: item.name,
    listInfo: { ...item, coverImgUrl: item.coverImgUrl || item.picUrl },
    canRemove: false
  });
}
async function load(more = false) {
  if (more && loading.value) return;
  controller?.abort();
  controller = new AbortController();
  const token = ++generation,
    mode = kind.value,
    filter = selected.value;
  loading.value = true;
  error.value = '';
  if (!more) {
    items.value = [];
    offset = 0;
    hasMore.value = false;
    scrollbar.value?.scrollTo({ top: 0 });
  }
  try {
    const url = mode === 'album' ? '/album/new' : mode === 'toplist' ? '/toplist' : '/top/playlist';
    const { data } = await request.get(url, {
      params:
        mode === 'toplist'
          ? {}
          : {
              limit: 30,
              offset,
              ...(mode === 'album' ? { area: filter } : { cat: filter === '全部' ? '' : filter })
            },
      signal: controller.signal,
      timeout: 18000
    });
    if (token !== generation) return;
    const batch = mode === 'album' ? data.albums : mode === 'toplist' ? data.list : data.playlists;
    if (!Array.isArray(batch)) throw new Error('Invalid catalog response');
    items.value = more
      ? [...new Map([...items.value, ...batch].map((item) => [item.id, item])).values()]
      : batch;
    offset += batch.length;
    hasMore.value = mode !== 'toplist' && (data.more ?? batch.length === 30);
    snapshots.delete(mode + ':' + filter);
    snapshots.set(mode + ':' + filter, {
      items: items.value,
      offset,
      more: hasMore.value,
      savedAt: Date.now()
    });
    if (snapshots.size > 12) snapshots.delete(snapshots.keys().next().value!);
  } catch {
    if (token === generation) error.value = '网络或音乐资料服务暂时没有响应，请稍后重试。';
  } finally {
    if (token === generation) loading.value = false;
  }
}
watch(
  () => route.fullPath,
  () => {
    controller?.abort();
    ++generation;
    loading.value = false;
    if (!['/list', '/album', '/toplist'].includes(route.path)) return;
    const cached = snapshots.get(kind.value + ':' + selected.value);
    if (cached && Date.now() - cached.savedAt < 5 * 60_000) {
      items.value = cached.items;
      offset = cached.offset;
      hasMore.value = cached.more;
      error.value = '';
    } else void load();
  },
  { immediate: true }
);
onBeforeUnmount(() => {
  ++generation;
  controller?.abort();
});
</script>
<style scoped>
.listening-catalog {
  height: 100%;
  min-width: 0;
  background: var(--ty-bg, #fff);
  color: var(--ty-text, #252a34);
}
.catalog-scroll {
  height: 100%;
}
.catalog-content {
  width: 100%;
  max-width: 1458px;
  margin: 0 auto;
  padding: 32px var(--page-pr, 34px) 48px;
}
.catalog-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 26px;
  gap: 20px;
}
.catalog-eyebrow {
  font-size: 11px;
  letter-spacing: 2px;
  color: var(--ty-muted, #9096a3);
  margin-bottom: 8px;
}
.catalog-heading h1 {
  font-size: 28px;
  line-height: 1.35;
  font-weight: 650;
  letter-spacing: 0.5px;
}
.catalog-description {
  font-size: 13px;
  color: var(--ty-muted, #9096a3);
  margin-top: 9px;
}
.catalog-heading-icon {
  width: 54px;
  height: 54px;
  border-radius: 16px;
  display: grid;
  place-items: center;
  background: var(--ty-tint, #fff0f3);
  color: #e75369;
  font-size: 26px;
}
.catalog-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 10px;
  padding-bottom: 24px;
  border-bottom: 1px solid var(--ty-border, #edf0f3);
}
.catalog-filters button {
  border: 1px solid transparent;
  padding: 6px 16px;
  border-radius: 6px;
  font-size: 12px;
  color: var(--ty-muted, #9096a3);
  transition: background 0.15s;
}
.catalog-filters button:hover {
  background: var(--ty-hover, #f3f5f7);
  color: var(--ty-text, #252a34);
}
.catalog-filters button.selected {
  color: #e75369;
  background: var(--ty-tint, #fff0f3);
  font-weight: 600;
}
.catalog-section-heading {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 24px 0 18px;
}
.catalog-section-heading h2 {
  font-size: 16px;
  font-weight: 600;
}
.catalog-section-heading > span {
  font-size: 11px;
  color: var(--ty-muted, #9096a3);
}
.catalog-grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 26px 20px;
}
.catalog-card,
.catalog-skeleton {
  min-width: 0;
}
.catalog-cover {
  position: relative;
  aspect-ratio: 1;
  border-radius: 9px;
  overflow: hidden;
  background: var(--ty-hover, #f3f5f7);
}
.catalog-open {
  position: relative;
  width: 100%;
  height: 100%;
  display: block;
}
.catalog-open img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s;
}
.catalog-open:hover img {
  transform: scale(1.035);
}
.catalog-rank {
  position: absolute;
  left: 10px;
  top: 7px;
  color: white;
  font-size: 23px;
  font-weight: 650;
  text-shadow: 0 1px 5px #0008;
}
.catalog-count {
  position: absolute;
  right: 7px;
  top: 7px;
  display: flex;
  gap: 4px;
  color: #fff;
  font-size: 10px;
  text-shadow: 0 1px 5px #000b;
}
.catalog-hover-play {
  position: absolute;
  right: 10px;
  bottom: 10px;
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: #fffe;
  color: #d6445c;
  font-size: 20px;
  opacity: 0;
  transition: opacity 0.15s;
}
.catalog-open:hover .catalog-hover-play,
.catalog-open:focus-visible .catalog-hover-play {
  opacity: 1;
}
.catalog-bookmark {
  position: absolute;
  bottom: 9px;
  left: 9px;
  width: 26px;
  height: 26px;
  background: #0006;
  color: white;
  border-radius: 6px;
  opacity: 0;
  display: grid;
  place-items: center;
}
.catalog-cover:hover .catalog-bookmark,
.catalog-bookmark:focus-visible,
.catalog-bookmark.saved {
  opacity: 1;
}
.catalog-bookmark.saved {
  background: #e75369;
}
.catalog-name {
  font-size: 13px;
  text-align: left;
  line-height: 1.65;
  margin-top: 10px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.catalog-name:hover {
  color: #e75369;
}
.catalog-meta {
  font-size: 11px;
  line-height: 1.6;
  color: var(--ty-muted, #9096a3);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin-top: 4px;
}
.catalog-skeleton-cover {
  aspect-ratio: 1;
  border-radius: 9px;
}
.catalog-skeleton-line {
  height: 10px;
  width: 82%;
  border-radius: 4px;
  margin-top: 12px;
}
.catalog-skeleton-line.short {
  width: 45%;
  height: 8px;
  margin-top: 8px;
}
.catalog-state {
  min-height: 320px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  text-align: center;
  padding: 35px;
  gap: 12px;
}
.catalog-state > i {
  font-size: 38px;
  color: var(--ty-muted, #9096a3);
  margin-bottom: 4px;
}
.catalog-state h3 {
  font-size: 16px;
  font-weight: 550;
}
.catalog-state p {
  font-size: 12px;
  color: var(--ty-muted, #9096a3);
}
.catalog-state button,
.catalog-footer button {
  font-size: 12px;
  border: 1px solid var(--ty-border, #e3e7ed);
  border-radius: 7px;
  padding: 8px 20px;
  margin-top: 8px;
  color: #e75369;
}
.catalog-footer {
  text-align: center;
  padding-top: 36px;
  font-size: 11px;
  color: var(--ty-muted, #9096a3);
}
.catalog-footer button {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
.catalog-footer button:disabled {
  opacity: 0.6;
  cursor: wait;
}
.catalog-footer p {
  margin-bottom: 10px;
}
@media (max-width: 1150px) {
  .catalog-grid {
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 24px 17px;
  }
}
@media (max-width: 950px) {
  .catalog-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
@media (max-width: 600px) {
  .catalog-content {
    padding: 22px 18px 34px;
  }
  .catalog-heading {
    margin-bottom: 22px;
  }
  .catalog-heading h1 {
    font-size: 24px;
  }
  .catalog-heading-icon {
    width: 44px;
    height: 44px;
    font-size: 23px;
    border-radius: 12px;
  }
  .catalog-description {
    font-size: 11px;
  }
  .catalog-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 20px 12px;
  }
  .catalog-name {
    font-size: 11px;
  }
  .catalog-meta {
    font-size: 10px;
  }
  .catalog-filters {
    gap: 7px 5px;
    padding-bottom: 18px;
  }
  .catalog-filters button {
    padding: 5px 11px;
    font-size: 11px;
  }
  .catalog-bookmark {
    opacity: 1;
    width: 23px;
    height: 23px;
    left: 6px;
    bottom: 6px;
  }
  .catalog-section-heading {
    margin-top: 20px;
  }
}
</style>
