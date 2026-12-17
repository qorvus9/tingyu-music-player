<template>
  <BaseSongItem
    ref="base"
    class="tingyu-search-row"
    :class="{ 'is-current': current }"
    :item="item"
    :index="index"
    @play="(song) => $emit('play', song)"
  >
    <template #index
      ><button
        class="tingyu-row-number"
        :aria-label="'播放：' + item.name"
        @click.stop="base?.handlePlay(item)"
      >
        <span>{{ String(index + 1).padStart(2, '0') }}</span
        ><i class="ri-play-fill" /></button
    ></template>
    <template #content>
      <div class="tingyu-row-title">
        <img
          v-if="item.picUrl"
          :src="getImgUrl(item.picUrl, '100y100')"
          alt=""
          loading="lazy"
        /><span v-else class="tingyu-row-cover"><i class="ri-disc-line" /></span>
        <div>
          <strong :title="item.name">{{ item.name }}</strong
          ><span>{{ (item.ar || []).map((a) => a.name).join(' / ') }}</span>
        </div>
      </div>
      <span class="tingyu-row-album" :title="item.al?.name">{{ item.al?.name || '—' }}</span>
    </template>
    <template #operating>
      <button
        class="tingyu-row-like"
        :class="{ saved: favorite }"
        :aria-label="(favorite ? '取消喜欢：' : '喜欢：') + item.name"
        @click.stop="base?.toggleFavorite($event)"
      >
        <i :class="favorite ? 'ri-heart-fill' : 'ri-heart-line'" />
      </button>
      <span class="tingyu-row-duration">{{ duration }}</span>
    </template>
  </BaseSongItem>
</template>
<script setup lang="ts">
import { computed, ref } from 'vue';
import BaseSongItem from '@/components/common/songItemCom/BaseSongItem.vue';
import { usePlayerStore } from '@/store';
import { getImgUrl } from '@/utils';
import type { SongResult } from '@/types/music';
const props = defineProps<{ item: SongResult; index: number }>();
defineEmits(['play']);
const base = ref<InstanceType<typeof BaseSongItem>>(),
  player = usePlayerStore();
const current = computed(() => player.playMusic?.id === props.item.id);
const favorite = computed(() => player.favoriteList.includes(props.item.id));
const duration = computed(() => {
  const ms = Number(props.item.dt || props.item.duration || 0);
  if (!ms) return '--:--';
  const seconds = Math.floor(ms / 1000);
  return (
    Math.floor(seconds / 60)
      .toString()
      .padStart(2, '0') +
    ':' +
    (seconds % 60).toString().padStart(2, '0')
  );
});
</script>
<style scoped>
.tingyu-search-row {
  display: grid !important;
  grid-template-columns: 30px minmax(0, 1fr) minmax(100px, 0.55fr) 40px 56px;
  gap: 14px;
  padding: 11px 12px !important;
  min-height: 76px;
  color: var(--ty-text);
}
.tingyu-search-row:hover {
  background: var(--ty-hover) !important;
}
.tingyu-search-row.is-current .tingyu-row-title strong {
  color: #e75369;
}
.tingyu-row-number {
  position: relative;
  height: 32px;
  border: 0;
  background: none;
  color: var(--ty-muted);
  font-size: 12px;
  cursor: pointer;
}
.tingyu-row-number i {
  display: none;
  font-size: 20px;
}
.tingyu-search-row:hover .tingyu-row-number span,
.tingyu-row-number:focus-visible span {
  display: none;
}
.tingyu-search-row:hover .tingyu-row-number i,
.tingyu-row-number:focus-visible i {
  display: inline;
}
.tingyu-row-title {
  display: flex;
  gap: 13px;
  align-items: center;
  min-width: 0;
}
.tingyu-row-title img,
.tingyu-row-cover {
  width: 48px;
  height: 48px;
  border-radius: 6px;
  flex-shrink: 0;
  object-fit: cover;
  background: var(--ty-hover);
}
.tingyu-row-cover {
  display: grid;
  place-items: center;
  font-size: 22px;
  color: var(--ty-muted);
}
.tingyu-row-title div {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.tingyu-row-title strong,
.tingyu-row-title div > span,
.tingyu-row-album {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.tingyu-row-title strong {
  font-size: 14px;
  font-weight: 500;
  color: var(--ty-text);
}
.tingyu-row-title div > span,
.tingyu-row-album,
.tingyu-row-duration {
  color: var(--ty-muted);
  font-size: 12px;
}
.tingyu-row-like {
  width: 32px;
  height: 32px;
  border: 0;
  background: none;
  color: var(--ty-muted);
  font-size: 19px;
  cursor: pointer;
}
.tingyu-row-like.saved,
.tingyu-row-like:hover {
  color: #e75369;
}
.tingyu-row-duration {
  font-variant-numeric: tabular-nums;
  text-align: right;
}
@media (max-width: 760px) {
  .tingyu-search-row {
    grid-template-columns: 25px minmax(0, 1fr) 32px 44px;
    gap: 8px;
  }
  .tingyu-row-album {
    display: none;
  }
}
</style>
