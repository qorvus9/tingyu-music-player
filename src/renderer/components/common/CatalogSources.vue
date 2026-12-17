<template>
  <div v-if="enabled" class="catalog-sources" aria-label="曲库来源">
    <button
      v-for="item in sources"
      :key="item.id"
      :class="{ active: source === item.id }"
      @click="choose(item.id)"
    >
      {{ item.name }}
    </button>
  </div>
</template>
<script setup lang="ts">
import { ref, watch } from 'vue';
import { useRoute } from 'vue-router';
const enabled = import.meta.env.VITE_PRIVATE_MUSIC;
const emit = defineEmits(['change']);
const source = ref(localStorage.getItem('catalogSource') || '163');
const route = useRoute();
watch(() => route.fullPath, () => { source.value = localStorage.getItem('catalogSource') || '163'; });
const sources = [
  { id: '163', name: '网易云' },
  { id: 'qq', name: 'QQ 音乐' },
  { id: 'kg', name: '酷狗' },
  { id: 'kg-lite', name: '酷狗概念版' }
];
function choose(value: string) {
  if (source.value === value) return;
  source.value = value;
  localStorage.setItem('catalogSource', value);
  emit('change', value);
}
</script>
<style scoped>
.catalog-sources {
  display: flex;
  gap: 8px;
  padding: 12px 0;
  overflow-x: auto;
  flex-shrink: 0;
}
.catalog-sources button {
  white-space: nowrap;
  padding: 8px 14px;
  border-radius: 22px;
  background: #8881;
  color: inherit;
  min-height: 40px;
}
.catalog-sources .active {
  background: #22c55e;
  color: white;
}
</style>
