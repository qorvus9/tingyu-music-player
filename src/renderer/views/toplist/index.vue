<template><ListeningCatalog v-if="privateMusic" /><OriginalPage v-else /></template>
<script setup lang="ts">
import ListeningCatalog from '@/views/catalog/ListeningCatalog.vue';
import OriginalPage from './OriginalPage.vue';
const privateMusic=import.meta.env.VITE_PRIVATE_MUSIC;
</script>
