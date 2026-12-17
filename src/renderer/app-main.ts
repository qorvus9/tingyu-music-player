import './index.css';
import '@/assets/css/mobile.css';
import 'animate.css';
import 'remixicon/fonts/remixicon.css';
import '@/assets/css/tingyu.css';

import { createApp } from 'vue';

import i18n from '@/../i18n/renderer';
import router from '@/router';
import pinia from '@/store';
import { flushDebouncedStorage } from '@/utils/debouncedStorage';
import { connectPrivateAccountStores } from '@/services/privateAccount';
import { isElectron } from '@/utils';

import App from './App.vue';
import directives from './directive';

// Web 端注册最小 Service Worker，使站点满足 PWA 可安装条件（#640/#382）
if (!isElectron && import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/alger/sw.js', { scope: '/alger/' }).catch((error) => {
      console.warn('[PWA] Service Worker 注册失败:', error);
    });
  });
}

const app = createApp(App);

Object.keys(directives).forEach((key: string) => {
  app.directive(key, directives[key as keyof typeof directives]);
});

app.use(pinia);
if (import.meta.env.VITE_PRIVATE_MUSIC) connectPrivateAccountStores(pinia, flushDebouncedStorage);
app.use(router);
app.use(i18n as any);
app.mount('#app');
