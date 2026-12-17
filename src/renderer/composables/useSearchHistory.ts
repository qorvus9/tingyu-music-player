import { readonly, ref } from 'vue';
export interface SearchHistoryItem {
  keyword: string;
  type: number;
}
const key = 'searchHistory';
const history = ref<SearchHistoryItem[]>([]);
function normalize(value: unknown): SearchHistoryItem[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  return value
    .flatMap((item) => {
      const keyword = typeof item?.keyword === 'string' ? item.keyword.trim().slice(0, 200) : '';
      if (!keyword || seen.has(keyword)) return [];
      seen.add(keyword);
      return [
        {
          keyword,
          type:
            Number.isSafeInteger(Number(item.type)) && Number(item.type) > 0 ? Number(item.type) : 1
        }
      ];
    })
    .slice(0, 20);
}
function refresh() {
  try {
    history.value = normalize(JSON.parse(localStorage.getItem(key) || '[]'));
  } catch {
    history.value = [];
  }
}
function persist() {
  try {
    if (history.value.length) localStorage.setItem(key, JSON.stringify(history.value));
    else localStorage.removeItem(key);
  } catch {
    /* Keep the current session usable when browser storage is full or disabled. */
  }
}
export function recordSearch(keyword: string, type = 1) {
  refresh();
  history.value = normalize([
    { keyword, type },
    ...history.value.filter((item) => item.keyword !== keyword.trim())
  ]);
  persist();
}
refresh();
window.addEventListener('storage', (event) => {
  if (event.key === key || event.key === null) refresh();
});
export function useSearchHistory() {
  return {
    searchHistory: readonly(history),
    refreshSearchHistory: refresh,
    saveSearchHistory: recordSearch,
    clearSearchHistory: () => {
      history.value = [];
      persist();
    },
    removeSearchHistory: (item: { keyword: string }) => {
      refresh();
      history.value = history.value.filter((row) => row.keyword !== item.keyword);
      persist();
    }
  };
}
