<template><ListeningHome v-if="privateMusic" /><OriginalHome v-else /></template>
<script setup lang="ts">
import ListeningHome from './ListeningHome.vue';
import OriginalHome from './OriginalHome.vue';
const privateMusic = import.meta.env.VITE_PRIVATE_MUSIC;
</script>
