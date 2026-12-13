import type {
  ActivityType,
  DiscussionCategory,
  MediaType,
  Prisma,
  PrismaClient,
} from '@prisma/client';
import { ApiError } from './errors.js';

export type ClientMediaType = 'movie' | 'tv';

export function parseMediaType(
  raw: unknown,
  fallback?: MediaType
): MediaType {
  if (typeof raw === 'string') {
    const upper = raw.trim().toUpperCase();
    if (upper === 'MOVIE') return 'MOVIE';
    if (upper === 'TV') return 'TV';
  }
  if (fallback) return fallback;
  throw new ApiError(400, 'INVALID_MEDIA_TYPE', 'mediaType must be "MOVIE" or "TV".');
}

export function toClientMediaType(mediaType: MediaType): ClientMediaType {
  return mediaType === 'TV' ? 'tv' : 'movie';
}

export function parsePositiveIntParam(raw: unknown, fieldName: string): number {
  const num = Number(raw);
  if (!Number.isInteger(num) || num <= 0) {
    throw new ApiError(400, 'INVALID_ID', `${fieldName} must be a positive integer.`);
  }
  return num;
}

export function parsePaginationQuery(query: { page?: unknown; limit?: unknown }, defaultLimit = 20) {
  const rawPage = Number(query.page ?? 1);
  const rawLimit = Number(query.limit ?? defaultLimit);
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const limit =
    Number.isInteger(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 50) : defaultLimit;
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

export function computeInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'CV';
  return parts
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

const CLIENT_TO_DB_CATEGORY: Record<string, DiscussionCategory> = {
  'general discussion': 'GENERAL_DISCUSSION',
  general_discussion: 'GENERAL_DISCUSSION',
  'theories and predictions': 'THEORIES_AND_PREDICTIONS',
  theories_and_predictions: 'THEORIES_AND_PREDICTIONS',
  'ending explained': 'ENDING_EXPLAINED',
  ending_explained: 'ENDING_EXPLAINED',
  'characters and casting': 'CHARACTERS_AND_CASTING',
  characters_and_casting: 'CHARACTERS_AND_CASTING',
  recommendations: 'RECOMMENDATIONS',
  'news and announcements': 'NEWS_AND_ANNOUNCEMENTS',
  news_and_announcements: 'NEWS_AND_ANNOUNCEMENTS',
};

const DB_TO_CLIENT_CATEGORY: Record<DiscussionCategory, string> = {
  GENERAL_DISCUSSION: 'General Discussion',
  THEORIES_AND_PREDICTIONS: 'Theories and Predictions',
  ENDING_EXPLAINED: 'Ending Explained',
  CHARACTERS_AND_CASTING: 'Characters and Casting',
  RECOMMENDATIONS: 'Recommendations',
  NEWS_AND_ANNOUNCEMENTS: 'News and Announcements',
};

export function parseDiscussionCategory(raw: unknown): DiscussionCategory {
  if (typeof raw !== 'string') {
    throw new ApiError(400, 'INVALID_CATEGORY', 'Discussion category is required.');
  }
  const mapped = CLIENT_TO_DB_CATEGORY[raw.trim().toLowerCase()];
  if (!mapped) {
    throw new ApiError(400, 'INVALID_CATEGORY', 'Unsupported discussion category.');
  }
  return mapped;
}

export function toClientDiscussionCategory(cat: DiscussionCategory): string {
  return DB_TO_CLIENT_CATEGORY[cat] || 'General Discussion';
}

export async function recordUserActivity(
  db: PrismaClient | Prisma.TransactionClient,
  input: {
    userId: string;
    activityType: ActivityType;
    tmdbId?: number | null;
    mediaType?: MediaType | null;
    metadata?: Prisma.InputJsonValue;
  }
): Promise<void> {
  await db.userActivity.create({
    data: {
      userId: input.userId,
      activityType: input.activityType,
      tmdbId: input.tmdbId ?? null,
      mediaType: input.mediaType ?? null,
      ...(input.metadata !== undefined ? { metadata: input.metadata } : {}),
    },
  });
}
