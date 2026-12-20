export const STORAGE_KEY = 'mona-bookmarks';
export const SEPARATOR = ' :: ';
const BASE62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

export interface Bookmark {
  url: string;
  slug: string;
}

/** Normalises user input to an absolute http(s) URL string, or null if invalid. */
export function normalizeUrl(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const trimmed = input.trim();
  if (!trimmed || /\s/.test(trimmed)) return null;
  const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed);
  const candidate = hasScheme ? trimmed : `https://${trimmed.replace(/^\/\//, '')}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    if (!parsed.hostname.includes('.') && parsed.hostname !== 'localhost') return null;
    return parsed.href.replace(/^(https?:\/\/[^/?#]+)\/$/, '$1');
  } catch {
    return null;
  }
}

/** Generates "mona-" plus a 4-character base62 suffix. */
export function generateSlug(random: () => number = Math.random): string {
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += BASE62[Math.floor(random() * BASE62.length) % BASE62.length];
  }
  return `mona-${suffix}`;
}

function isBookmark(value: unknown): value is Bookmark {
  if (typeof value !== 'object' || value === null) return false;
  const { url, slug } = value as Record<string, unknown>;
  return (
    typeof url === 'string' &&
    typeof slug === 'string' &&
    normalizeUrl(url) !== null &&
    /^mona-[0-9A-Za-z]+$/.test(slug)
  );
}

/** Parses a raw stored value into valid bookmarks; never throws. */
export function parseStored(raw: unknown): Bookmark[] {
  if (typeof raw !== 'string' || !raw) return [];
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];
  const seen = new Set<string>();
  const result: Bookmark[] = [];
  for (const item of data) {
    if (!isBookmark(item) || seen.has(item.slug)) continue;
    seen.add(item.slug);
    result.push({ url: item.url, slug: item.slug });
  }
  return result;
}

export function serialize(bookmarks: Bookmark[]): string {
  return JSON.stringify(bookmarks.map(({ url, slug }) => ({ url, slug })));
}

export function formatBookmark(b: Bookmark): string {
  return `${b.url}${SEPARATOR}${b.slug}`;
}

/** Creates a bookmark with a slug unique among existing ones, or null for an invalid URL. */
export function createBookmark(
  input: unknown,
  existing: Bookmark[],
  random: () => number = Math.random,
): Bookmark | null {
  const url = normalizeUrl(input);
  if (!url) return null;
  const taken = new Set(existing.map((b) => b.slug));
  let slug = generateSlug(random);
  for (let i = 0; i < 50 && taken.has(slug); i++) slug = generateSlug(random);
  if (taken.has(slug)) return null;
  return { url, slug };
}
