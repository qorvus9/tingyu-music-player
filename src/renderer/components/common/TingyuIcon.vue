<template>
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <template v-if="name==='home'"><path d="m3.5 10 8.5-7 8.5 7v9a1.5 1.5 0 0 1-1.5 1.5h-5V14h-4v6.5H5A1.5 1.5 0 0 1 3.5 19z" /></template>
    <template v-else-if="name==='list'"><path d="M4 5.5h16M4 10.5h12M4 15.5h7M17.5 14v6m-3-3h6" /></template>
    <template v-else-if="name==='chart'"><path d="M5 19.5v-8M12 19.5v-15M19 19.5v-11" /></template>
    <template v-else-if="name==='disc'"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2"/><path d="M6.5 11a5.5 5.5 0 0 1 4.5-4.5M13 17.5a5.5 5.5 0 0 0 4.5-4.5" /></template>
    <template v-else-if="name==='search'"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/></template>
    <template v-else-if="name==='heart'"><path d="M12 20s-8.5-5.3-8.5-11.2C3.5 3.7 10 2.7 12 7c2-4.3 8.5-3.3 8.5 1.8C20.5 14.7 12 20 12 20z"/></template>
    <template v-else-if="name==='history'"><path d="M4 7.5A8.5 8.5 0 1 1 3.6 15M3.5 3.5v4.8h4.8M12 7.3V12l3.3 2"/></template>
    <template v-else><circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.5"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2"/></template>
  </svg>
</template>
<script setup lang="ts">defineProps<{name:string}>();</script>
<style scoped>svg{width:20px;height:20px;flex-shrink:0}</style>
