import { ref } from 'vue';

export interface SavedPlaylist {
  id: number | string;
  name: string;
  picUrl?: string;
  coverImgUrl?: string;
  trackCount?: number;
}
const key = 'tingyu:saved-playlists';
function read(): SavedPlaylist[] {
  try {
    const data = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(data) ? data.filter((p) => p && p.id && typeof p.name === 'string') : [];
  } catch {
    return [];
  }
}
const saved = ref<SavedPlaylist[]>(read());
window.addEventListener('storage', (event) => {
  if (event.key === key) saved.value = read();
});
export function useSavedPlaylists() {
  const has = (id: number | string) => saved.value.some((p) => String(p.id) === String(id));
  const toggle = (item: SavedPlaylist) => {
    saved.value = has(item.id)
      ? saved.value.filter((p) => String(p.id) !== String(item.id))
      : [
          ...saved.value,
          {
            id: item.id,
            name: item.name,
            picUrl: item.picUrl || item.coverImgUrl,
            trackCount: item.trackCount
          }
        ];
    localStorage.setItem(key, JSON.stringify(saved.value));
  };
  return { saved, has, toggle };
}
