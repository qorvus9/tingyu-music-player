export const LIBRARY_KEYS = [
  'favoriteList',
  'dislikeList',
  'tingyu:saved-playlists',
  'searchHistory',
  'play-history-store'
] as const;
export type LibraryValues = Record<string, string | null>;
function parse(value: string | null, fallback: any) {
  try {
    return value === null ? fallback : JSON.parse(value);
  } catch {
    return fallback;
  }
}
function identity(item: any): string {
  return item && typeof item === 'object'
    ? item.keyword !== undefined
      ? 'q:' + item.keyword
      : String(item.source || '') + ':' + String(item.id ?? item.name)
    : typeof item + ':' + String(item);
}
function mergeList(base: any[], local: any[], remote: any[], limit: number) {
  const original = new Map(base.map((item) => [identity(item), item]));
  const here = new Map(local.map((item) => [identity(item), item]));
  const removed = new Set([...original.keys()].filter((key) => !here.has(key)));
  const changed = local.filter(
    (item) =>
      !original.has(identity(item)) ||
      JSON.stringify(item) !== JSON.stringify(original.get(identity(item)))
  );
  const result = new Map<string, any>();
  for (const item of changed) result.set(identity(item), item);
  for (const item of remote)
    if (!removed.has(identity(item)) && !result.has(identity(item)))
      result.set(identity(item), item);
  return [...result.values()].slice(0, limit);
}
export function mergeLibraryValue(
  key: string,
  base: string | null,
  local: string | null,
  remote: string | null
): string | null {
  if (local === base) return remote;
  if (remote === base || local === remote) return local;
  if (key === 'play-history-store') {
    const b = parse(base, {}),
      l = parse(local, {}),
      r = parse(remote, {}),
      merged: Record<string, any[]> = {};
    for (const field of [
      'musicHistory',
      'podcastHistory',
      'playlistHistory',
      'albumHistory',
      'podcastRadioHistory'
    ])
      merged[field] = mergeList(
        Array.isArray(b[field]) ? b[field] : [],
        Array.isArray(l[field]) ? l[field] : [],
        Array.isArray(r[field]) ? r[field] : [],
        500
      );
    return JSON.stringify(merged);
  }
  const b = parse(base, []),
    l = parse(local, []),
    r = parse(remote, []);
  return JSON.stringify(
    mergeList(
      Array.isArray(b) ? b : [],
      Array.isArray(l) ? l : [],
      Array.isArray(r) ? r : [],
      key === 'searchHistory' ? 20 : 5000
    )
  );
}
