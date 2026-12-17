import type { SongResult } from '@/types/music';
import type { MusicHistoryItem } from '@/utils/persistedSong';

type Catalog = '163' | 'qq' | 'kg';
type SongIdentity = Pick<SongResult, 'id' | 'name' | 'ar' | 'artists'>;

export interface RecommendationArtist {
  name: string;
  key: string;
  source: Catalog;
}

const normalize = (text: string) =>
  text.normalize('NFKC').trim().toLowerCase().replace(/\s+/g, ' ');
const artistsOf = (song: SongIdentity) => (song.ar?.length ? song.ar : song.artists) || [];
const songKeys = (song: SongIdentity) =>
  artistsOf(song)
    .filter((artist) => artist?.name)
    .map((artist) => `${normalize(song.name || '')}\0${normalize(artist.name)}`);

export function recommendationArtists(history: readonly MusicHistoryItem[], now = Date.now()) {
  const artists = new Map<string, RecommendationArtist & { score: number; strongest: number }>();
  for (const song of history.slice(0, 60)) {
    if (song.isPodcast) continue;
    const id = String(song.id);
    const source = id.startsWith('qq:') ? 'qq' : id.startsWith('kg:') ? 'kg' : '163';
    const days = Math.max(0, now - (song.lastPlayTime || 0)) / 86_400_000;
    const weight = (1 + Math.log2(Math.max(song.count || 1, 1))) / (1 + days / 30);
    const names = [
      ...new Set(
        artistsOf(song)
          .map((artist) => artist?.name?.trim())
          .filter(Boolean)
      )
    ];
    for (const name of names) {
      const key = normalize(name);
      if (['未知歌手', '未知艺术家', '群星', 'various artists', 'unknown artist'].includes(key))
        continue;
      const score = weight / names.length;
      const previous = artists.get(key);
      if (!previous) {
        artists.set(key, { name, key, source, score, strongest: score });
      } else {
        previous.score += score;
        if (score > previous.strongest) {
          previous.source = source;
          previous.strongest = score;
        }
      }
    }
  }
  return [...artists.values()]
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(({ name, key, source }) => ({ name, key, source }));
}

export function songsByArtist(songs: SongResult[], artist: RecommendationArtist) {
  return songs.filter(
    (song) =>
      song?.name &&
      artistsOf(song).some((entry) => entry?.name && normalize(entry.name) === artist.key)
  );
}

export function rankRecommendations(
  groups: readonly SongResult[][],
  history: readonly MusicHistoryItem[],
  disliked: readonly SongResult['id'][],
  limit = 12
) {
  const seenIds = new Set([...history.map((song) => song.id), ...disliked].map(String));
  const seenSongs = new Set(history.flatMap(songKeys));
  const pools = groups.map((group) => group.filter((song) => !seenIds.has(String(song.id))));
  const result: SongResult[] = [];
  // Rotate among artists so that a single large catalog cannot fill the entire list.
  for (let index = 0; index < Math.max(0, ...pools.map((pool) => pool.length)); index++) {
    for (const pool of pools) {
      const song = pool[index];
      if (!song || seenIds.has(String(song.id))) continue;
      const keys = songKeys(song);
      if (keys.some((key) => seenSongs.has(key))) continue;
      seenIds.add(String(song.id));
      keys.forEach((key) => seenSongs.add(key));
      result.push(song);
      if (result.length === limit) return result;
    }
  }
  return result;
}
