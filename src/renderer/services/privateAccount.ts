import { ref } from 'vue';
import { LIBRARY_KEYS, mergeLibraryValue, type LibraryValues } from './privateLibraryMerge';
export const privateAccount = ref<{ id: string; name: string } | null>(null);
export const accountSync = ref('正在同步');
export const legacyImportAvailable = ref(false);
const OWNER = 'tingyu:account-owner',
  LEGACY = 'tingyu:legacy-library-backup';
const localKeys = [
  ...LIBRARY_KEYS,
  'player-core-store',
  'playlist-store',
  'user',
  'token',
  'cookie',
  'loginType',
  'player-currentTime',
  'mobile_search_history'
];
let values: LibraryValues = {},
  revisions: Record<string, number> = {},
  busy = false,
  stopped = false;
let flushStores: (() => void) | undefined;
let applyStores: ((key: string, value: string | null) => void) | undefined;
const read = (): LibraryValues =>
  Object.fromEntries(LIBRARY_KEYS.map((key) => [key, localStorage.getItem(key)]));
const normalized = (data: any): LibraryValues =>
  Object.fromEntries(
    LIBRARY_KEYS.map((key) => [key, typeof data?.[key] === 'string' ? data[key] : null])
  );
function cache() {
  if (!privateAccount.value || localStorage.getItem(OWNER) !== privateAccount.value.id) return;
  localStorage.setItem(
    'tingyu:account-cache:' + privateAccount.value.id,
    JSON.stringify({
      values: read(),
      base: values,
      revisions,
      local: Object.fromEntries(
        ['player-core-store', 'playlist-store'].map((key) => [key, localStorage.getItem(key)])
      )
    })
  );
}
function write(key: string, value: string | null) {
  if (localStorage.getItem(key) === value) return;
  if (value === null) localStorage.removeItem(key);
  else localStorage.setItem(key, value);
  applyStores?.(key, value);
  window.dispatchEvent(new StorageEvent('storage', { key, newValue: value }));
}
async function call(path: string, init: RequestInit = {}) {
  const response = await fetch('/api/account/' + path, {
    ...init,
    credentials: 'same-origin',
    headers: {
      ...init.headers,
      ...(privateAccount.value ? { 'X-Tingyu-User': privateAccount.value.id } : {})
    },
    signal: AbortSignal.timeout(15000)
  });
  const data = await response.json();
  if (response.status === 401 || data.code === 'ACCOUNT_CHANGED') {
    stopped = true;
    cache();
    location.replace('/_login?next=%2Falger%2F');
    throw new Error('请重新登录');
  }
  if (!response.ok && data.code !== 'CONFLICT') throw new Error(data.msg || '同步失败');
  return data;
}
function integrate(remote: { values: LibraryValues; revisions: Record<string, number> }) {
  const local = read(),
    next = normalized(remote.values);
  for (const key of LIBRARY_KEYS)
    write(key, mergeLibraryValue(key, values[key] ?? null, local[key], next[key]));
  values = next;
  revisions = remote.revisions || {};
  cache();
}
export async function syncPrivateLibrary() {
  if (busy || stopped || !privateAccount.value) return;
  busy = true;
  try {
    flushStores?.();
    for (let attempt = 0; attempt < 3; attempt++) {
      const local = read();
      const changes = LIBRARY_KEYS.filter((key) => local[key] !== (values[key] ?? null)).map(
        (key) => ({ key, value: local[key], baseRevision: revisions[key] || 0 })
      );
      if (!changes.length) {
        accountSync.value = '已同步';
        cache();
        return;
      }
      accountSync.value = '正在同步';
      cache();
      const result = await call('library', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ changes })
      });
      if (result.code === 'CONFLICT') {
        integrate(result);
        continue;
      }
      // Preserve edits made during the network request, rather than overwriting them with the acknowledgement.
      const current = read(),
        remote = normalized(result.values);
      for (const key of LIBRARY_KEYS) {
        const sent = changes.find((change) => change.key === key);
        write(
          key,
          sent
            ? mergeLibraryValue(key, sent.value, current[key], remote[key])
            : mergeLibraryValue(key, values[key] ?? null, current[key], remote[key])
        );
      }
      values = remote;
      revisions = result.revisions || {};
      cache();
    }
    accountSync.value = '待同步';
  } catch {
    accountSync.value = '离线，已保存在此设备';
    cache();
  } finally {
    busy = false;
  }
}
function showConnectionError() {
  const root = document.getElementById('app');
  if (!root) return;
  root.innerHTML =
    '<div class="layout-page" style="height:100vh;display:grid;place-items:center;background:#15161d;color:#eee;font:14px system-ui"><div style="text-align:center"><h2>暂时无法连接账号</h2><p>本地收藏和历史仍然保留，请联网后重试。</p><button id="account-retry" style="padding:12px 24px;background:#fa3658;color:white;border:0;border-radius:8px;cursor:pointer">重新连接</button></div></div>';
  root.querySelector('#account-retry')?.addEventListener('click', () => location.reload());
}
export async function initializePrivateAccount(): Promise<boolean> {
  try {
    const me = await call('me');
    privateAccount.value = me.user;
    const owner = localStorage.getItem(OWNER);
    if (owner !== me.user.id) {
      if (!owner && !localStorage.getItem(LEGACY)) {
        if (!localStorage.getItem('searchHistory')) { try { const mobile = JSON.parse(localStorage.getItem('mobile_search_history') || '[]'); if (Array.isArray(mobile) && mobile.length) localStorage.setItem('searchHistory', JSON.stringify(mobile.filter((word: unknown) => typeof word === 'string').map((keyword: string) => ({ keyword, type: 1 })))); } catch {} }
        const legacy = read();
        if (Object.values(legacy).some((value) => value && value !== '[]' && value !== '{}'))
          localStorage.setItem(LEGACY, JSON.stringify(legacy));
      }
      // Snapshot the old owner without reassigning their data to the next person.
      for (const key of localKeys) localStorage.removeItem(key);
      localStorage.setItem(OWNER, me.user.id);
    }
    let cached: any;
    try {
      cached = JSON.parse(localStorage.getItem('tingyu:account-cache:' + me.user.id) || 'null');
    } catch {
      cached = null;
    }
    if (owner !== me.user.id && cached) {
      for (const key of LIBRARY_KEYS) write(key, normalized(cached.values)[key]);
      for (const key of ['player-core-store', 'playlist-store'])
        if (typeof cached.local?.[key] === 'string') localStorage.setItem(key, cached.local[key]);
    }
    values = normalized(cached?.base);
    revisions = cached?.revisions || {};
    const library = await call('library');
    integrate(library);
    legacyImportAvailable.value = Boolean(localStorage.getItem(LEGACY));
    await syncPrivateLibrary();
    setInterval(() => {
      void syncPrivateLibrary();
    }, 1000);
    setInterval(async () => {
      if (busy || stopped) return;
      busy = true;
      try {
        integrate(await call('library'));
      } catch {
        accountSync.value = '离线，已保存在此设备';
      } finally {
        busy = false;
      }
    }, 30000);
    window.addEventListener('online', () => {
      void syncPrivateLibrary();
    });
    window.addEventListener('storage', (event) => {
      if (event.key === OWNER && event.newValue !== privateAccount.value?.id) {
        stopped = true;
        location.reload();
      }
    });
    window.addEventListener('pagehide', () => {
      if (stopped || !privateAccount.value) return;
      flushStores?.();
      cache();
      const local = read(),
        changes = LIBRARY_KEYS.filter((key) => local[key] !== values[key]).map((key) => ({
          key,
          value: local[key],
          baseRevision: revisions[key] || 0
        }));
      const body = JSON.stringify({ changes });
      if (changes.length && new TextEncoder().encode(body).length < 60000)
        void fetch('/api/account/library', {
          method: 'PUT',
          credentials: 'same-origin',
          keepalive: true,
          headers: { 'Content-Type': 'application/json', 'X-Tingyu-User': privateAccount.value.id },
          body
        }).catch(() => {});
    });
    return true;
  } catch {
    if (!stopped) showConnectionError();
    return false;
  }
}
export function connectPrivateAccountStores(pinia: any, flush?: () => void) {
  flushStores = flush;
  applyStores = (key, value) => {
    if (key === 'favoriteList' || key === 'dislikeList')
      pinia._s.get('favorite')?.$patch({ [key]: JSON.parse(value || '[]') });
    if (key === 'play-history-store')
      pinia._s
        .get('playHistory')
        ?.$patch(
          JSON.parse(
            value ||
              '{"musicHistory":[],"podcastHistory":[],"playlistHistory":[],"albumHistory":[],"podcastRadioHistory":[]}'
          )
        );
  };
}
export async function importLegacyLibrary() {
  const raw = localStorage.getItem(LEGACY);
  if (!raw) return;
  const legacy = normalized(JSON.parse(raw));
  for (const key of LIBRARY_KEYS)
    write(key, mergeLibraryValue(key, null, legacy[key], localStorage.getItem(key)));
  await syncPrivateLibrary();
  if (accountSync.value === '已同步') {
    localStorage.removeItem(LEGACY);
    legacyImportAvailable.value = false;
    location.reload();
  }
}
export async function logoutPrivateAccount() {
  await syncPrivateLibrary();
  cache();
  await call('logout', { method: 'POST' });
  stopped = true;
  for (const key of localKeys) localStorage.removeItem(key);
  // Keep the old owner marker, so later logins never treat their cache as anonymous legacy data.
  localStorage.setItem(OWNER, 'logged-out:' + privateAccount.value?.id);
  location.replace('/_login?next=%2Falger%2F');
}
