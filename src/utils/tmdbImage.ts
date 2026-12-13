export type TmdbPosterSize = 'w185' | 'w342' | 'w500' | 'w780' | 'original';
export type TmdbBackdropSize = 'w780' | 'w1280' | 'original';
export type TmdbProfileSize = 'w185' | 'h632' | 'original';
export type TmdbStillSize = 'w185' | 'w300' | 'w780' | 'original';
export type TmdbLogoSize = 'w92' | 'w185' | 'original';

export type TmdbImageSize =
  | TmdbPosterSize
  | TmdbBackdropSize
  | TmdbProfileSize
  | TmdbStillSize
  | TmdbLogoSize;

const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p';

/**
 * Resolves a TMDB image path (or full URL) into a ready-to-render TMDB CDN URL.
 */
export function getTmdbImageUrl(
  path: string | null | undefined,
  size: TmdbImageSize = 'w500'
): string | null {
  if (!path) return null;
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${TMDB_IMAGE_BASE}/${size}${normalized}`;
}
