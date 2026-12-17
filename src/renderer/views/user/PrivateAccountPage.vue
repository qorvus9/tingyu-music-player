<template><div class="tingyu-account-page"><h1>我的账号</h1><div class="account-profile"><span class="account-avatar"><i class="ri-user-3-line" /></span><div><strong>{{ privateAccount?.name }}</strong><p>{{ accountSync }}</p></div></div><p class="account-description">收藏、收藏歌单、搜索与播放历史跟随你的听屿账号同步。</p><div class="account-actions"><button @click="syncPrivateLibrary">立即同步</button><button v-if="legacyImportAvailable" @click="showImport = true">导入此设备原有收藏与历史</button><button @click="logout">退出登录</button></div><n-modal v-model:show="showImport" preset="card" title="导入原有音乐数据" style="width:min(420px,90vw)"><p>只在你确认后，将这台设备升级前保存的数据合并到当前账号。</p><div style="text-align:right;margin-top:20px"><n-button type="primary" @click="importLegacyLibrary">导入当前账号</n-button></div></n-modal></div></template>
<script setup lang="ts">
import {ref} from 'vue';
import {privateAccount,accountSync,legacyImportAvailable,syncPrivateLibrary,importLegacyLibrary,logoutPrivateAccount} from '@/services/privateAccount';
const showImport=ref(false);
function logout(){void logoutPrivateAccount().catch(()=>{accountSync.value='退出失败，请检查网络后重试';});}
</script>
<style scoped>
.tingyu-account-page{height:100%;padding:32px var(--page-pr,24px);background:var(--ty-bg,#fff);color:var(--ty-text,#252a34)}h1{font-size:24px;font-weight:650;margin:0 0 32px}.account-profile{display:flex;align-items:center;gap:18px}.account-avatar{display:grid;place-items:center;width:60px;height:60px;border-radius:50%;background:#fa365812;color:#fa3658;font-size:26px}strong{font-size:21px;font-weight:600}p{color:var(--ty-muted,#9095a3);font-size:13px;line-height:1.9;margin-top:6px}.account-description{margin:30px 0 22px;max-width:500px}.account-actions{display:flex;flex-wrap:wrap;gap:12px}.account-actions button{padding:11px 17px;border:0;background:#fa365810;color:#fa3658;font:13px system-ui;cursor:pointer;border-radius:8px}
</style>
