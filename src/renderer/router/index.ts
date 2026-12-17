import PrivateAccountPage from '@/views/user/PrivateAccountPage.vue';
import { recordSearch } from '@/composables/useSearchHistory';
import ListeningHome from '@/views/home/ListeningHome.vue';
import ListeningCatalog from '@/views/catalog/ListeningCatalog.vue';
import Search from '@/views/search/index.vue';
import SearchResult from '@/views/search/SearchResult.vue';
import Favorite from '@/views/favorite/index.vue';
import Recent from '@/views/history/index.vue';
import { createRouter, createWebHashHistory } from 'vue-router';

import AppLayout from '@/layout/AppLayout.vue';
import MiniLayout from '@/layout/MiniLayout.vue';
import homeRouter from '@/router/home';
import otherRouter from '@/router/other';
import { navigationTarget } from './navigation';
import { useSettingsStore } from '@/store/modules/settings';

import { useUserStore } from '../store/modules/user';

function getUserId(): string | null {
  const userStore = useUserStore();
  return userStore.user?.userId?.toString() || null;
}

// 由于 Vue Router 守卫在创建前不能直接使用组合式 API
// 我们创建一个辅助函数来获取 store 实例
let _settingsStore: ReturnType<typeof useSettingsStore> | null = null;
const getSettingsStore = () => {
  if (!_settingsStore) {
    _settingsStore = useSettingsStore();
  }
  return _settingsStore;
};

const loginRouter = {
  path: '/login',
  name: 'login',
  meta: {
    keepAlive: true,
    title: '登录',
    icon: 'icon-Home',
    back: true
  },
  component: () => import('@/views/login/index.vue')
};

// Keep route metadata lightweight for stores; eagerly bundle only here.
const privatePages = {
  user: PrivateAccountPage,
  home: ListeningHome,
  list: ListeningCatalog,
  toplist: ListeningCatalog,
  album: ListeningCatalog,
  search: Search,
  searchResult: SearchResult,
  favorite: Favorite,
  recent: Recent
};
const childRoutes = [...homeRouter, loginRouter, ...otherRouter].map((route) =>
  import.meta.env.VITE_PRIVATE_MUSIC && route.name in privatePages
    ? { ...route, component: privatePages[route.name as keyof typeof privatePages] }
    : route
);
const routes = [
  {
    path: '/',
    component: AppLayout,
    children: childRoutes
  },
  {
    path: '/lyric',
    component: () => import('@/views/lyric/index.vue')
  },
  {
    path: '/mini',
    component: MiniLayout
  }
];

const router = createRouter({
  routes,
  history: createWebHashHistory()
});

// 添加全局前置守卫
router.beforeEach((to, _, next) => {
  if (import.meta.env.VITE_PRIVATE_MUSIC && to.path === '/login') { location.assign('/_login?next=%2Falger%2F'); next(false); return; }
  const titles: Record<string, string> = {
    '/': '推荐',
    '/list': '精选歌单',
    '/album': '新碟',
    '/toplist': '排行榜',
    '/search': '搜索发现',
    '/search-result': '搜索结果',
    '/favorite': '我的喜欢',
    '/recent': '最近播放',
    '/set': '设置'
  };
  navigationTarget.value = {
    path: to.path,
    fullPath: to.fullPath,
    title: titles[to.path] || '页面'
  };
  const settingsStore = getSettingsStore();

  // 如果是迷你模式
  if (settingsStore.isMiniMode) {
    // 只允许访问 /mini 路由
    if (to.path === '/mini') {
      next();
    } else {
      next(false); // 阻止导航
    }
  } else if (to.path === '/mini') {
    // 如果不是迷你模式但想访问 /mini 路由，重定向到首页
    next('/');
  } else {
    // 其他情况正常导航
    next();
  }
});

// 添加全局后置钩子，记录页面访问
router.onError(() => {
  navigationTarget.value = null;
});
router.afterEach((to, _from, failure) => {
  if (!failure && to.path === '/search-result' && typeof to.query.keyword === 'string')
    recordSearch(to.query.keyword, Number(to.query.type) || 1);
  if (navigationTarget.value?.fullPath === to.fullPath) navigationTarget.value = null;
  const pageName = to.name?.toString() || to.path;
  // 使用setTimeout避免阻塞路由导航
  setTimeout(() => {
    const userId = getUserId();
    console.log('pageName', pageName, userId);
  }, 100);
});

export default router;
