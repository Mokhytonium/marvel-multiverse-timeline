import type { OrderMode } from './watchGraph';

export type ThemeMode = 'light' | 'dark';

export interface UrlAppState {
  watchedIds?: Set<string>;
  mediaId?: string | null;
  char?: string | null;
  focusId?: string | null;
  order?: OrderMode;
  theme?: ThemeMode;
  spoilerId?: string | null;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(str: string): Uint8Array | null {
  try {
    const padded = str.replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (padded.length % 4)) % 4;
    const binary = atob(padded + '='.repeat(padLen));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

/**
 * Compact 122-bit bitset encoder (16 bytes → ~22 chars Base64URL).
 * Zero backend needed to share an entire watched checklist in a URL.
 */
export function encodeWatchedBitset(
  watchedIds: Iterable<string>,
  orderedMediaIds: string[],
): string {
  const watchedSet = new Set(watchedIds);
  if (watchedSet.size === 0 || orderedMediaIds.length === 0) return '';
  const byteCount = Math.ceil(orderedMediaIds.length / 8);
  const bytes = new Uint8Array(byteCount);
  for (let i = 0; i < orderedMediaIds.length; i++) {
    if (watchedSet.has(orderedMediaIds[i])) {
      bytes[i >> 3] |= 1 << (i & 7);
    }
  }
  return bytesToBase64Url(bytes);
}

export function decodeWatchedBitset(
  encoded: string,
  orderedMediaIds: string[],
): Set<string> {
  const result = new Set<string>();
  if (!encoded) return result;
  const bytes = base64UrlToBytes(encoded);
  if (!bytes) return result;
  const limit = Math.min(orderedMediaIds.length, bytes.length * 8);
  for (let i = 0; i < limit; i++) {
    if ((bytes[i >> 3] & (1 << (i & 7))) !== 0) {
      result.add(orderedMediaIds[i]);
    }
  }
  return result;
}

export function readInitialUrlState(orderedMediaIds: string[]): UrlAppState {
  if (typeof window === 'undefined') return {};
  const params = new URLSearchParams(window.location.search);
  const state: UrlAppState = {};

  const w = params.get('w');
  if (w) state.watchedIds = decodeWatchedBitset(w, orderedMediaIds);

  const media = params.get('media');
  if (media) state.mediaId = media;

  const char = params.get('char');
  if (char) state.char = char;

  const focus = params.get('focus');
  if (focus) state.focusId = focus;

  const order = params.get('order');
  if (order === 'release' || order === 'chronological') state.order = order;

  const theme = params.get('theme');
  if (theme === 'dark' || theme === 'light') state.theme = theme;

  const spoiler = params.get('spoiler');
  if (spoiler) state.spoilerId = spoiler;

  return state;
}

export function buildShareUrl(state: {
  watchedIds?: Iterable<string>;
  orderedMediaIds: string[];
  mediaId?: string | null;
  char?: string | null;
  focusId?: string | null;
  order?: OrderMode;
  spoilerId?: string | null;
}): string {
  const url = new URL(window.location.href);
  url.search = '';
  if (state.watchedIds) {
    const encoded = encodeWatchedBitset(state.watchedIds, state.orderedMediaIds);
    if (encoded) url.searchParams.set('w', encoded);
  }
  if (state.mediaId) url.searchParams.set('media', state.mediaId);
  if (state.char) url.searchParams.set('char', state.char);
  if (state.focusId) url.searchParams.set('focus', state.focusId);
  if (state.order && state.order !== 'chronological') url.searchParams.set('order', state.order);
  if (state.spoilerId) url.searchParams.set('spoiler', state.spoilerId);
  return url.toString();
}

export function syncUrlParams(params: Record<string, string | null | undefined>): void {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  for (const [key, value] of Object.entries(params)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  window.history.replaceState(null, '', url.toString());
}
