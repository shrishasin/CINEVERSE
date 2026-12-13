import { Router } from 'express';
import { Prisma, type ReviewInteraction, type User, type UserReview } from '@prisma/client';
import { z } from 'zod';
import { assertValidRating, requirePrismaClient } from '../lib/prisma.js';
import { authenticateUser, optionalAuthenticateUser } from '../middleware/auth.js';
import { ApiError } from '../utils/errors.js';
import {
  computeInitials,
  parseMediaType,
  parsePaginationQuery,
  parsePositiveIntParam,
  recordUserActivity,
  toClientMediaType,
} from '../utils/prismaMappers.js';

export const reviewsRouter = Router();

const createReviewSchema = z.object({
  tmdbId: z.number().int().positive('tmdbId must be a positive integer.'),
  mediaType: z.enum(['MOVIE', 'TV', 'movie', 'tv']),
  rating: z.number().int().min(1).max(10).nullable().optional(),
  title: z.string().trim().min(2, 'Headline must be at least 2 characters.').max(160),
  content: z.string().trim().min(5, 'Review content must be at least 5 characters.').max(5000),
  tags: z.array(z.string().trim().min(1).max(32)).max(6).optional(),
  containsSpoilers: z.boolean().optional(),
  titleName: z.string().trim().max(200).optional(),
});

const patchReviewSchema = z
  .object({
    rating: z.number().int().min(1).max(10).nullable().optional(),
    title: z.string().trim().min(2).max(160).optional(),
    content: z.string().trim().min(5).max(5000).optional(),
    tags: z.array(z.string().trim().min(1).max(32)).max(6).optional(),
    containsSpoilers: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one review field to update.',
  });

const reviewInteractionSchema = z.object({
  type: z.enum(['LIKE', 'HELPFUL', 'like', 'helpful']),
});

function parseBody<T>(schema: z.ZodType<T>, raw: unknown): T {
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new ApiError(
      400,
      'VALIDATION_ERROR',
      parsed.error.issues[0]?.message || 'Invalid review payload.'
    );
  }
  return parsed.data;
}

type ReviewWithAuthorAndInteractions = UserReview & {
  user: Pick<User, 'id' | 'name' | 'username' | 'avatar'>;
  interactions: Pick<ReviewInteraction, 'userId' | 'interactionType'>[];
};

function serializeReview(rev: ReviewWithAuthorAndInteractions, viewerId?: string) {
  let likesCount = 0;
  let helpfulCount = 0;
  let likedByMe = false;
  let helpfulByMe = false;

  for (const interaction of rev.interactions) {
    if (interaction.interactionType === 'LIKE') {
      likesCount += 1;
      if (viewerId && interaction.userId === viewerId) likedByMe = true;
    } else if (interaction.interactionType === 'HELPFUL') {
      helpfulCount += 1;
      if (viewerId && interaction.userId === viewerId) helpfulByMe = true;
    }
  }

  return {
    id: rev.id,
    tmdbId: rev.tmdbId,
    mediaType: toClientMediaType(rev.mediaType),
    rating: rev.rating,
    title: rev.title,
    content: rev.content,
    tags: rev.tags,
    containsSpoilers: rev.containsSpoilers,
    createdAt: rev.createdAt.toISOString(),
    updatedAt: rev.updatedAt.toISOString(),
    author: {
      id: rev.user.id,
      name: rev.user.name,
      username: rev.user.username,
      avatar: rev.user.avatar,
      avatarInitials: computeInitials(rev.user.name),
    },
    likesCount,
    helpfulCount,
    likedByMe,
    helpfulByMe,
    isOwner: Boolean(viewerId && rev.userId === viewerId),
  };
}

// Public review stats for a title (must precede /:idOrTmdbId)
reviewsRouter.get('/:tmdbId/stats', async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const tmdbId = parsePositiveIntParam(req.params.tmdbId, 'tmdbId');
    const mediaType = parseMediaType(req.query.mediaType ?? 'MOVIE');

    const reviews = await prisma.userReview.findMany({
      where: { tmdbId, mediaType },
      select: { rating: true, containsSpoilers: true },
    });

    const rated = reviews.filter((r): r is { rating: number; containsSpoilers: boolean } => r.rating !== null);
    const averageRating =
      rated.length > 0
        ? Number((rated.reduce((sum, r) => sum + r.rating, 0) / rated.length).toFixed(2))
        : 0;

    res.status(200).json({
      success: true,
      data: {
        tmdbId,
        mediaType: toClientMediaType(mediaType),
        totalReviews: reviews.length,
        averageReviewRating: averageRating,
        spoilerCount: reviews.filter((r) => r.containsSpoilers).length,
      },
    });
  } catch (err) {
    next(err);
  }
});

// Handles both GET /api/reviews/:tmdbId?mediaType=MOVIE and GET /api/reviews/:reviewId
reviewsRouter.get('/:idOrTmdbId', optionalAuthenticateUser, async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const rawParam = String(req.params.idOrTmdbId || '').trim();
    const viewerId = req.authUser?.id;

    if (/^\d+$/.test(rawParam)) {
      const tmdbId = parsePositiveIntParam(rawParam, 'tmdbId');
      const mediaType = parseMediaType(req.query.mediaType ?? 'MOVIE');
      const sort = String(req.query.sort ?? 'newest');
      const { page, limit, skip } = parsePaginationQuery(req.query, 10);

      const where = { tmdbId, mediaType };
      const allReviews = await prisma.userReview.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, username: true, avatar: true } },
          interactions: { select: { userId: true, interactionType: true } },
        },
        orderBy:
          sort === 'oldest'
            ? { createdAt: 'asc' }
            : sort === 'highest'
            ? [{ rating: 'desc' }, { createdAt: 'desc' }]
            : { createdAt: 'desc' },
      });

      const serialized = allReviews.map((rev) => serializeReview(rev, viewerId));

      if (sort === 'helpful') {
        serialized.sort((a, b) => b.helpfulCount - a.helpfulCount || b.createdAt.localeCompare(a.createdAt));
      }

      const paged = serialized.slice(skip, skip + limit);
      res.status(200).json({
        success: true,
        data: {
          items: paged,
          page,
          pageSize: limit,
          totalItems: serialized.length,
          totalPages: Math.max(1, Math.ceil(serialized.length / limit)),
        },
      });
      return;
    }

    const review = await prisma.userReview.findUnique({
      where: { id: rawParam },
      include: {
        user: { select: { id: true, name: true, username: true, avatar: true } },
        interactions: { select: { userId: true, interactionType: true } },
      },
    });

    if (!review) {
      throw new ApiError(404, 'REVIEW_NOT_FOUND', 'Review not found.');
    }

    res.status(200).json({
      success: true,
      data: {
        review: serializeReview(review, viewerId),
      },
    });
  } catch (err) {
    next(err);
  }
});

reviewsRouter.post('/', authenticateUser, async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const body = parseBody(createReviewSchema, req.body);
    if (body.rating !== undefined && body.rating !== null) {
      assertValidRating(body.rating);
    }
    const mediaType = parseMediaType(body.mediaType);
    const userId = req.authUser!.id;

    const existing = await prisma.userReview.findUnique({
      where: {
        userId_tmdbId_mediaType: { userId, tmdbId: body.tmdbId, mediaType },
      },
      select: { id: true },
    });

    if (existing) {
      throw new ApiError(
        409,
        'REVIEW_ALREADY_EXISTS',
        'You have already published a review for this title. Edit your existing review instead.'
      );
    }

    const created = await prisma.$transaction(async (tx) => {
      const review = await tx.userReview.create({
        data: {
          userId,
          tmdbId: body.tmdbId,
          mediaType,
          rating: body.rating ?? null,
          title: body.title,
          content: body.content,
          tags: body.tags ?? [],
          containsSpoilers: body.containsSpoilers ?? false,
        },
        include: {
          user: { select: { id: true, name: true, username: true, avatar: true } },
          interactions: { select: { userId: true, interactionType: true } },
        },
      });

      await recordUserActivity(tx, {
        userId,
        activityType: 'REVIEW',
        tmdbId: body.tmdbId,
        mediaType,
        metadata: {
          reviewId: review.id,
          headline: body.title,
          ...(body.titleName ? { titleName: body.titleName } : {}),
        },
      });

      return review;
    });

    res.status(201).json({
      success: true,
      data: {
        review: serializeReview(created, userId),
      },
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      next(
        new ApiError(
          409,
          'REVIEW_ALREADY_EXISTS',
          'You have already published a review for this title.'
        )
      );
      return;
    }
    next(err);
  }
});

reviewsRouter.patch('/:reviewId', authenticateUser, async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const reviewId = String(req.params.reviewId || '').trim();
    const body = parseBody(patchReviewSchema, req.body);
    if (body.rating !== undefined && body.rating !== null) {
      assertValidRating(body.rating);
    }

    const existing = await prisma.userReview.findUnique({
      where: { id: reviewId },
      select: { id: true, userId: true },
    });

    if (!existing) {
      throw new ApiError(404, 'REVIEW_NOT_FOUND', 'Review not found.');
    }

    if (existing.userId !== req.authUser!.id) {
      throw new ApiError(403, 'FORBIDDEN', 'You can only edit your own reviews.');
    }

    const updated = await prisma.userReview.update({
      where: { id: reviewId },
      data: {
        ...(body.rating !== undefined ? { rating: body.rating } : {}),
        ...(body.title !== undefined ? { title: body.title } : {}),
        ...(body.content !== undefined ? { content: body.content } : {}),
        ...(body.tags !== undefined ? { tags: body.tags } : {}),
        ...(body.containsSpoilers !== undefined ? { containsSpoilers: body.containsSpoilers } : {}),
      },
      include: {
        user: { select: { id: true, name: true, username: true, avatar: true } },
        interactions: { select: { userId: true, interactionType: true } },
      },
    });

    res.status(200).json({
      success: true,
      data: {
        review: serializeReview(updated, req.authUser!.id),
      },
    });
  } catch (err) {
    next(err);
  }
});

reviewsRouter.delete('/:reviewId', authenticateUser, async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const reviewId = String(req.params.reviewId || '').trim();

    const existing = await prisma.userReview.findUnique({
      where: { id: reviewId },
      select: { id: true, userId: true },
    });

    if (!existing) {
      throw new ApiError(404, 'REVIEW_NOT_FOUND', 'Review not found.');
    }

    if (existing.userId !== req.authUser!.id) {
      throw new ApiError(403, 'FORBIDDEN', 'You can only delete your own reviews.');
    }

    await prisma.userReview.delete({ where: { id: reviewId } });

    res.status(200).json({
      success: true,
      data: { deleted: true, reviewId },
    });
  } catch (err) {
    next(err);
  }
});

reviewsRouter.post('/:reviewId/interactions', authenticateUser, async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const reviewId = String(req.params.reviewId || '').trim();
    const body = parseBody(reviewInteractionSchema, req.body);
    const interactionType = body.type.toUpperCase() as 'LIKE' | 'HELPFUL';
    const userId = req.authUser!.id;

    const reviewExists = await prisma.userReview.findUnique({
      where: { id: reviewId },
      select: { id: true, tmdbId: true, mediaType: true },
    });
    if (!reviewExists) {
      throw new ApiError(404, 'REVIEW_NOT_FOUND', 'Review not found.');
    }

    const existing = await prisma.reviewInteraction.findUnique({
      where: {
        userId_reviewId_interactionType: { userId, reviewId, interactionType },
      },
      select: { id: true },
    });

    if (existing) {
      throw new ApiError(
        409,
        'DUPLICATE_INTERACTION',
        `You have already marked this review as ${interactionType.toLowerCase()}.`
      );
    }

    await prisma.reviewInteraction.create({
      data: { userId, reviewId, interactionType },
    });

    const refreshed = await prisma.userReview.findUniqueOrThrow({
      where: { id: reviewId },
      include: {
        user: { select: { id: true, name: true, username: true, avatar: true } },
        interactions: { select: { userId: true, interactionType: true } },
      },
    });

    res.status(201).json({
      success: true,
      data: {
        review: serializeReview(refreshed, userId),
      },
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      next(new ApiError(409, 'DUPLICATE_INTERACTION', 'Interaction already recorded.'));
      return;
    }
    next(err);
  }
});

reviewsRouter.delete('/:reviewId/interactions', authenticateUser, async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const reviewId = String(req.params.reviewId || '').trim();
    const rawType = req.query.type ?? (req.body as { type?: unknown } | undefined)?.type ?? 'LIKE';
    const parsed = parseBody(reviewInteractionSchema, { type: rawType });
    const interactionType = parsed.type.toUpperCase() as 'LIKE' | 'HELPFUL';
    const userId = req.authUser!.id;

    const deleted = await prisma.reviewInteraction.deleteMany({
      where: { userId, reviewId, interactionType },
    });

    const refreshed = await prisma.userReview.findUnique({
      where: { id: reviewId },
      include: {
        user: { select: { id: true, name: true, username: true, avatar: true } },
        interactions: { select: { userId: true, interactionType: true } },
      },
    });

    res.status(200).json({
      success: true,
      data: {
        removed: deleted.count > 0,
        review: refreshed ? serializeReview(refreshed, userId) : null,
      },
    });
  } catch (err) {
    next(err);
  }
});
