import { ApiError } from './errors.js';

export function parsePositiveInt(raw: string | undefined, name: string): number {
  if (!raw || !/^\d+$/.test(raw)) {
    throw new ApiError(400, 'INVALID_PARAMETER', `Parameter "${name}" must be a positive integer.`);
  }
  const value = Number.parseInt(raw, 10);
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new ApiError(400, 'INVALID_PARAMETER', `Parameter "${name}" must be greater than zero.`);
  }
  return value;
}

export function parsePage(raw: unknown): number {
  if (raw === undefined || raw === null || raw === '') return 1;
  const rawStr = String(raw).trim();
  if (!/^\d+$/.test(rawStr)) {
    throw new ApiError(400, 'INVALID_PARAMETER', 'Parameter "page" must be a positive integer.');
  }
  const parsed = Number.parseInt(rawStr, 10);
  if (parsed < 1) {
    throw new ApiError(400, 'INVALID_PARAMETER', 'Parameter "page" must be at least 1.');
  }
  // TMDB enforces a maximum page of 500
  return Math.min(parsed, 500);
}

export function parseSeasonNumber(raw: string | undefined): number {
  if (!raw || !/^\d+$/.test(raw)) {
    throw new ApiError(
      400,
      'INVALID_PARAMETER',
      'Parameter "season_number" must be a non-negative integer.'
    );
  }
  const value = Number.parseInt(raw, 10);
  if (!Number.isSafeInteger(value) || value < 0 || value > 200) {
    throw new ApiError(400, 'INVALID_PARAMETER', 'Parameter "season_number" is out of range.');
  }
  return value;
}

export function parseSafeQuery(raw: unknown, maxLength = 120): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().slice(0, maxLength);
}

export function parseGenreIds(raw: unknown): string | undefined {
  if (typeof raw !== 'string' || !raw.trim() || raw === 'all') return undefined;
  // Allow comma-separated numeric TMDB genre IDs only
  const cleaned = raw
    .split(',')
    .map((part) => part.trim())
    .filter((part) => /^\d+$/.test(part));
  return cleaned.length > 0 ? cleaned.join(',') : undefined;
}

export function parseYear(raw: unknown): number | undefined {
  if (typeof raw !== 'string' || !raw.trim() || raw === 'all') return undefined;
  if (!/^\d{4}$/.test(raw.trim())) return undefined;
  const year = Number.parseInt(raw.trim(), 10);
  if (year < 1880 || year > 2035) return undefined;
  return year;
}

export function parseLanguage(raw: unknown): string | undefined {
  if (typeof raw !== 'string' || !raw.trim() || raw === 'all') return undefined;
  const code = raw.trim().toLowerCase();
  return /^[a-z]{2}$/.test(code) ? code : undefined;
}

export function parseMinRating(raw: unknown): number | undefined {
  if (raw === undefined || raw === null || raw === '' || raw === '0') return undefined;
  const num = Number(raw);
  if (Number.isNaN(num) || num <= 0 || num > 10) return undefined;
  return Math.min(Math.max(num, 0), 10);
}

export function parseRegionCode(raw: unknown): string {
  if (typeof raw !== 'string' || !raw.trim()) return 'IN';
  const upper = raw.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(upper)) {
    throw new ApiError(400, 'INVALID_PARAMETER', 'Parameter "region" must be a 2-letter ISO country code.');
  }
  return upper;
}

const MOVIE_SORT_WHITELIST: Record<string, string> = {
  popularity: 'popularity.desc',
  rating: 'vote_average.desc',
  vote_average: 'vote_average.desc',
  releaseDate: 'primary_release_date.desc',
  release_date: 'primary_release_date.desc',
};

const TV_SORT_WHITELIST: Record<string, string> = {
  popularity: 'popularity.desc',
  rating: 'vote_average.desc',
  vote_average: 'vote_average.desc',
  releaseDate: 'first_air_date.desc',
  first_air_date: 'first_air_date.desc',
};

export function parseMovieSort(raw: unknown): string {
  if (typeof raw !== 'string') return 'popularity.desc';
  return MOVIE_SORT_WHITELIST[raw] ?? 'popularity.desc';
}

export function parseTvSort(raw: unknown): string {
  if (typeof raw !== 'string') return 'popularity.desc';
  return TV_SORT_WHITELIST[raw] ?? 'popularity.desc';
}
