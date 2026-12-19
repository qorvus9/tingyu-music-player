<template>
  <span v-if="label" class="playback-quality" :title="details">{{ label }}</span>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

import { usePlayerStore } from '@/store/modules/player';

const player = usePlayerStore();
const { t } = useI18n();
const quality = computed(() => {
  const song = player.playMusic;
  return song?.playMusicUrl && !song.playLoading ? song.playbackQuality : undefined;
});
const bitrate = computed(() => {
  const value = quality.value?.bitrate;
  return value && value > 0 ? `${Math.round(value / 1000)} kbps` : '';
});
const label = computed(() => {
  const { level, format } = quality.value || {};
  if (level && ['jymaster', 'hires', 'jyeffect', 'sky', 'dolby'].includes(level)) {
    return t(`settings.playback.qualityOptions.${level}`);
  }
  if (format === 'flac') return `FLAC ${t('settings.playback.qualityOptions.lossless')}`;
  if (level === 'lossless') return t('settings.playback.qualityOptions.lossless');
  return bitrate.value || format?.toUpperCase() || (level ? t(`settings.playback.qualityOptions.${level}`) : '');
});
const details = computed(() => [quality.value?.format?.toUpperCase(), bitrate.value].filter(Boolean).join(' · '));
</script>

<style scoped>
.playback-quality {
  display: inline-block;
  flex-shrink: 0;
  padding: 1px 4px;
  border: 1px solid currentColor;
  border-radius: 4px;
  font-size: 10px;
  line-height: 1.2;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
</style>
