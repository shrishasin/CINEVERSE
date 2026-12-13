import { Router } from 'express';
import { Prisma, type PrismaClient, type UserRole, type UserStatus } from '@prisma/client';
import { z } from 'zod';
import { requirePrismaClient } from '../lib/prisma.js';
import { authenticateUser, requireAdmin } from '../middleware/auth.js';
import { ApiError } from '../utils/errors.js';
import {
  computeInitials,
  parseDiscussionCategory,
  parseMediaType,
  parsePaginationQuery,
  toClientDiscussionCategory,
  toClientMediaType,
} from '../utils/prismaMappers.js';

export const adminRouter = Router();

adminRouter.use(authenticateUser, requireAdmin);

function parseBody<T>(schema: z.ZodType<T>, raw: unknown): T {
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new ApiError(
      400,
      'VALIDATION_ERROR',
      parsed.error.issues[0]?.message || 'Invalid admin request payload.'
    );
  }
  return parsed.data;
}

async function recordAdminAudit(
  db: PrismaClient | Prisma.TransactionClient,
  input: {
    adminId: string;
    actionType: string;
    targetEntity: string;
    targetId: string;
    metadata?: Prisma.InputJsonValue;
  }
): Promise<void> {
  await db.adminAuditLog.create({
    data: {
      adminId: input.adminId,
      actionType: input.actionType,
      targetEntity: input.targetEntity,
      targetId: input.targetId,
      ...(input.metadata !== undefined ? { metadata: input.metadata } : {}),
    },
  });
}

// ============================================================================
// 1. OVERVIEW ANALYTICS (Real PostgreSQL counts + activity window)
// ============================================================================
adminRouter.get('/overview', async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const rawDays = Number(req.query.days ?? 30);
    const days = [7, 30, 90].includes(rawDays) ? rawDays : 30;
    const sinceDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const [
      totalUsers,
      suspendedUsersCount,
      totalReviews,
      totalDiscussions,
      totalComments,
      totalRatings,
      totalReminders,
      totalFeaturedTitles,
      activeByActivity,
      activeBySessions,
      recentUsers,
      recentActivity,
      recentModerationEvents,
      wlPairs,
      favPairs,
      wdPairs,
      rtPairs,
      rvPairs,
      discPairs,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { status: 'SUSPENDED' } }),
      prisma.userReview.count(),
      prisma.discussion.count(),
      prisma.discussionComment.count(),
      prisma.userRating.count(),
      prisma.releaseReminder.count(),
      prisma.featuredTitle.count({ where: { isActive: true } }),
      prisma.userActivity.findMany({
        where: { createdAt: { gte: sinceDate } },
        distinct: ['userId'],
        select: { userId: true },
      }),
      prisma.refreshSession.findMany({
        where: { createdAt: { gte: sinceDate }, revokedAt: null },
        distinct: ['userId'],
        select: { userId: true },
      }),
      prisma.user.findMany({
        where: { createdAt: { gte: sinceDate } },
        select: { createdAt: true },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.userActivity.findMany({
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: {
          user: { select: { id: true, name: true, username: true } },
        },
      }),
      prisma.adminAuditLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: {
          admin: { select: { id: true, name: true, username: true } },
        },
      }),
      prisma.watchlistItem.findMany({ distinct: ['tmdbId', 'mediaType'], select: { tmdbId: true, mediaType: true } }),
      prisma.favourite.findMany({ distinct: ['tmdbId', 'mediaType'], select: { tmdbId: true, mediaType: true } }),
      prisma.watchedTitle.findMany({ distinct: ['tmdbId', 'mediaType'], select: { tmdbId: true, mediaType: true } }),
      prisma.userRating.findMany({ distinct: ['tmdbId', 'mediaType'], select: { tmdbId: true, mediaType: true } }),
      prisma.userReview.findMany({ distinct: ['tmdbId', 'mediaType'], select: { tmdbId: true, mediaType: true } }),
      prisma.discussion.findMany({
        where: { tmdbId: { not: null }, mediaType: { not: null } },
        distinct: ['tmdbId', 'mediaType'],
        select: { tmdbId: true, mediaType: true },
      }),
    ]);

    const activeUserIds = new Set([
      ...activeByActivity.map((a) => a.userId),
      ...activeBySessions.map((s) => s.userId),
    ]);

    const referencedTitleKeys = new Set<string>();
    for (const pair of [...wlPairs, ...favPairs, ...wdPairs, ...rtPairs, ...rvPairs]) {
      referencedTitleKeys.add(`${pair.mediaType}-${pair.tmdbId}`);
    }
    for (const pair of discPairs) {
      if (pair.tmdbId && pair.mediaType) {
        referencedTitleKeys.add(`${pair.mediaType}-${pair.tmdbId}`);
      }
    }

    const regMap = new Map<string, number>();
    for (const u of recentUsers) {
      const dayKey = u.createdAt.toISOString().slice(0, 10);
      regMap.set(dayKey, (regMap.get(dayKey) ?? 0) + 1);
    }
    const registrationsOverTime = Array.from(regMap.entries()).map(([date, count]) => ({
      date,
      count,
    }));

    res.status(200).json({
      success: true,
      data: {
        windowDays: days,
        activeWindowDefinition: `Distinct users with activity or active refresh sessions in the last ${days} days`,
        metrics: {
          totalUsers,
          activeUsers: activeUserIds.size,
          suspendedUsers: suspendedUsersCount,
          referencedTitles: referencedTitleKeys.size,
          totalReviews,
          totalDiscussions,
          totalComments,
          totalRatings,
          totalReminders,
          totalFeaturedTitles,
          reportedContentCount: null, // Explicitly unavailable: no reporting queue table exists in schema
        },
        registrationsOverTime,
        recentActivity: recentActivity.map((a) => ({
          id: a.id,
          activityType: a.activityType,
          tmdbId: a.tmdbId,
          mediaType: a.mediaType ? toClientMediaType(a.mediaType) : null,
          metadata: a.metadata ?? null,
          createdAt: a.createdAt.toISOString(),
          user: a.user,
        })),
        recentModerationEvents: recentModerationEvents.map((log) => ({
          id: log.id,
          actionType: log.actionType,
          targetEntity: log.targetEntity,
          targetId: log.targetId,
          metadata: log.metadata ?? null,
          createdAt: log.createdAt.toISOString(),
          admin: log.admin,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// 2. USER MANAGEMENT
// ============================================================================
const changeRoleSchema = z.object({
  role: z.enum(['USER', 'ADMIN']),
});

const changeStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'SUSPENDED']),
  reason: z.string().trim().max(300).optional(),
});

adminRouter.get('/users', async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const { page, limit, skip } = parsePaginationQuery(req.query, 15);
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const roleFilter =
      req.query.role === 'USER' || req.query.role === 'ADMIN'
        ? (req.query.role as UserRole)
        : undefined;
    const statusFilter =
      req.query.status === 'ACTIVE' || req.query.status === 'SUSPENDED'
        ? (req.query.status as UserStatus)
        : undefined;

    const where: Prisma.UserWhereInput = {
      ...(roleFilter ? { role: roleFilter } : {}),
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: 'insensitive' } },
              { username: { contains: q, mode: 'insensitive' } },
              { email: { contains: q, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [users, totalItems] = await Promise.all([
      prisma.user.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        select: {
          id: true,
          name: true,
          username: true,
          email: true,
          bio: true,
          avatar: true,
          role: true,
          status: true,
          suspendedAt: true,
          suspensionReason: true,
          createdAt: true,
          _count: {
            select: {
              reviews: true,
              discussions: true,
              comments: true,
              ratings: true,
              watchlist: true,
            },
          },
        },
      }),
      prisma.user.count({ where }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        items: users.map((u) => ({
          id: u.id,
          name: u.name,
          username: u.username,
          email: u.email,
          bio: u.bio,
          avatar: u.avatar,
          avatarInitials: computeInitials(u.name),
          role: u.role,
          status: u.status,
          suspendedAt: u.suspendedAt?.toISOString() ?? null,
          suspensionReason: u.suspensionReason,
          createdAt: u.createdAt.toISOString(),
          counts: u._count,
        })),
        page,
        pageSize: limit,
        totalItems,
        totalPages: Math.max(1, Math.ceil(totalItems / limit)),
      },
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/users/:userId', async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const userId = String(req.params.userId || '').trim();

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        username: true,
        email: true,
        bio: true,
        avatar: true,
        role: true,
        status: true,
        suspendedAt: true,
        suspensionReason: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            reviews: true,
            discussions: true,
            comments: true,
            ratings: true,
            watchlist: true,
            favourites: true,
            watchedTitles: true,
          },
        },
        activities: {
          orderBy: { createdAt: 'desc' },
          take: 15,
          select: {
            id: true,
            activityType: true,
            tmdbId: true,
            mediaType: true,
            metadata: true,
            createdAt: true,
          },
        },
      },
    });

    if (!user) {
      throw new ApiError(404, 'USER_NOT_FOUND', 'User not found.');
    }

    res.status(200).json({
      success: true,
      data: {
        user: {
          id: user.id,
          name: user.name,
          username: user.username,
          email: user.email,
          bio: user.bio,
          avatar: user.avatar,
          avatarInitials: computeInitials(user.name),
          role: user.role,
          status: user.status,
          suspendedAt: user.suspendedAt?.toISOString() ?? null,
          suspensionReason: user.suspensionReason,
          createdAt: user.createdAt.toISOString(),
          updatedAt: user.updatedAt.toISOString(),
          counts: user._count,
          recentActivity: user.activities.map((a) => ({
            id: a.id,
            activityType: a.activityType,
            tmdbId: a.tmdbId,
            mediaType: a.mediaType ? toClientMediaType(a.mediaType) : null,
            metadata: a.metadata ?? null,
            createdAt: a.createdAt.toISOString(),
          })),
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/users/:userId/role', async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const targetUserId = String(req.params.userId || '').trim();
    const body = parseBody(changeRoleSchema, req.body);

    const target = await prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true, username: true, role: true, status: true },
    });

    if (!target) {
      throw new ApiError(404, 'USER_NOT_FOUND', 'User not found.');
    }

    if (target.id === req.authUser!.id && body.role !== 'ADMIN') {
      throw new ApiError(
        400,
        'CANNOT_DEMOTE_SELF',
        'Administrators cannot remove their own ADMIN role.'
      );
    }

    if (target.role === 'ADMIN' && body.role === 'USER') {
      const activeAdmins = await prisma.user.count({
        where: { role: 'ADMIN', status: 'ACTIVE' },
      });
      if (activeAdmins <= 1) {
        throw new ApiError(
          400,
          'LAST_ADMIN_PROTECTED',
          'Cannot demote the last active administrator.'
        );
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id: targetUserId },
        data: { role: body.role },
        select: {
          id: true,
          name: true,
          username: true,
          email: true,
          role: true,
          status: true,
        },
      });

      await recordAdminAudit(tx, {
        adminId: req.authUser!.id,
        actionType: 'USER_ROLE_CHANGED',
        targetEntity: 'USER',
        targetId: targetUserId,
        metadata: {
          username: target.username,
          previousRole: target.role,
          newRole: body.role,
        },
      });

      return user;
    });

    res.status(200).json({
      success: true,
      data: { user: updated },
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/users/:userId/status', async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const targetUserId = String(req.params.userId || '').trim();
    const body = parseBody(changeStatusSchema, req.body);

    const target = await prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true, username: true, role: true, status: true },
    });

    if (!target) {
      throw new ApiError(404, 'USER_NOT_FOUND', 'User not found.');
    }

    if (target.id === req.authUser!.id && body.status === 'SUSPENDED') {
      throw new ApiError(
        400,
        'CANNOT_SUSPEND_SELF',
        'Administrators cannot suspend their own account.'
      );
    }

    if (target.role === 'ADMIN' && body.status === 'SUSPENDED') {
      const activeAdmins = await prisma.user.count({
        where: { role: 'ADMIN', status: 'ACTIVE' },
      });
      if (activeAdmins <= 1) {
        throw new ApiError(
          400,
          'LAST_ADMIN_PROTECTED',
          'Cannot suspend the last active administrator.'
        );
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id: targetUserId },
        data:
          body.status === 'SUSPENDED'
            ? {
                status: 'SUSPENDED',
                suspendedAt: new Date(),
                suspensionReason: body.reason || 'Suspended by administrator',
              }
            : {
                status: 'ACTIVE',
                suspendedAt: null,
                suspensionReason: null,
              },
        select: {
          id: true,
          name: true,
          username: true,
          email: true,
          role: true,
          status: true,
          suspendedAt: true,
          suspensionReason: true,
        },
      });

      if (body.status === 'SUSPENDED') {
        await tx.refreshSession.updateMany({
          where: { userId: targetUserId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }

      await recordAdminAudit(tx, {
        adminId: req.authUser!.id,
        actionType: body.status === 'SUSPENDED' ? 'USER_SUSPENDED' : 'USER_RESTORED',
        targetEntity: 'USER',
        targetId: targetUserId,
        metadata: {
          username: target.username,
          previousStatus: target.status,
          newStatus: body.status,
          ...(body.reason ? { reason: body.reason } : {}),
        },
      });

      return user;
    });

    res.status(200).json({
      success: true,
      data: {
        user: {
          ...updated,
          suspendedAt: updated.suspendedAt?.toISOString() ?? null,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// 3. CONTENT MODERATION (Reviews, Discussions, Comments)
// ============================================================================
adminRouter.get('/moderation/reviews', async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const { page, limit, skip } = parsePaginationQuery(req.query, 15);
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const spoilersOnly = req.query.spoilersOnly === 'true';

    const where: Prisma.UserReviewWhereInput = {
      ...(spoilersOnly ? { containsSpoilers: true } : {}),
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: 'insensitive' } },
              { content: { contains: q, mode: 'insensitive' } },
              { user: { username: { contains: q, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const [items, totalItems] = await Promise.all([
      prisma.userReview.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          user: { select: { id: true, name: true, username: true } },
          _count: { select: { interactions: true } },
        },
      }),
      prisma.userReview.count({ where }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        items: items.map((r) => ({
          id: r.id,
          tmdbId: r.tmdbId,
          mediaType: toClientMediaType(r.mediaType),
          rating: r.rating,
          title: r.title,
          content: r.content,
          containsSpoilers: r.containsSpoilers,
          interactionsCount: r._count.interactions,
          createdAt: r.createdAt.toISOString(),
          author: r.user,
        })),
        page,
        pageSize: limit,
        totalItems,
        totalPages: Math.max(1, Math.ceil(totalItems / limit)),
      },
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/moderation/reviews/:reviewId', async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const reviewId = String(req.params.reviewId || '').trim();
    const reason =
      typeof req.query.reason === 'string' && req.query.reason.trim()
        ? req.query.reason.trim().slice(0, 200)
        : 'Removed by moderator';

    const existing = await prisma.userReview.findUnique({
      where: { id: reviewId },
      select: { id: true, userId: true, title: true, tmdbId: true, mediaType: true },
    });

    if (!existing) {
      throw new ApiError(404, 'REVIEW_NOT_FOUND', 'Review not found.');
    }

    await prisma.$transaction(async (tx) => {
      await tx.userReview.delete({ where: { id: reviewId } });
      await recordAdminAudit(tx, {
        adminId: req.authUser!.id,
        actionType: 'REVIEW_REMOVED',
        targetEntity: 'REVIEW',
        targetId: reviewId,
        metadata: {
          authorId: existing.userId,
          tmdbId: existing.tmdbId,
          mediaType: existing.mediaType,
          headline: existing.title.slice(0, 120),
          reason,
        },
      });
    });

    res.status(200).json({
      success: true,
      data: { deleted: true, reviewId },
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/moderation/discussions', async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const { page, limit, skip } = parsePaginationQuery(req.query, 15);
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const category =
      typeof req.query.category === 'string' &&
      req.query.category.trim() !== '' &&
      req.query.category.trim().toLowerCase() !== 'all'
        ? parseDiscussionCategory(req.query.category)
        : undefined;

    const where: Prisma.DiscussionWhereInput = {
      ...(category ? { category } : {}),
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: 'insensitive' } },
              { content: { contains: q, mode: 'insensitive' } },
              { user: { username: { contains: q, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const [items, totalItems] = await Promise.all([
      prisma.discussion.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          user: { select: { id: true, name: true, username: true } },
          _count: { select: { comments: true } },
        },
      }),
      prisma.discussion.count({ where }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        items: items.map((d) => ({
          id: d.id,
          title: d.title,
          content: d.content,
          category: toClientDiscussionCategory(d.category),
          containsSpoilers: d.containsSpoilers,
          tmdbId: d.tmdbId,
          mediaType: d.mediaType ? toClientMediaType(d.mediaType) : null,
          associatedTitleName: d.associatedTitleName,
          commentCount: d._count.comments,
          createdAt: d.createdAt.toISOString(),
          author: d.user,
        })),
        page,
        pageSize: limit,
        totalItems,
        totalPages: Math.max(1, Math.ceil(totalItems / limit)),
      },
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/moderation/discussions/:discussionId', async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const discussionId = String(req.params.discussionId || '').trim();
    const reason =
      typeof req.query.reason === 'string' && req.query.reason.trim()
        ? req.query.reason.trim().slice(0, 200)
        : 'Removed by moderator';

    const existing = await prisma.discussion.findUnique({
      where: { id: discussionId },
      select: { id: true, userId: true, title: true },
    });

    if (!existing) {
      throw new ApiError(404, 'DISCUSSION_NOT_FOUND', 'Discussion not found.');
    }

    await prisma.$transaction(async (tx) => {
      await tx.discussion.delete({ where: { id: discussionId } });
      await recordAdminAudit(tx, {
        adminId: req.authUser!.id,
        actionType: 'DISCUSSION_REMOVED',
        targetEntity: 'DISCUSSION',
        targetId: discussionId,
        metadata: {
          authorId: existing.userId,
          title: existing.title.slice(0, 120),
          reason,
        },
      });
    });

    res.status(200).json({
      success: true,
      data: { deleted: true, discussionId },
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/moderation/comments', async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const { page, limit, skip } = parsePaginationQuery(req.query, 15);
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

    const where: Prisma.DiscussionCommentWhereInput = q
      ? {
          OR: [
            { content: { contains: q, mode: 'insensitive' } },
            { user: { username: { contains: q, mode: 'insensitive' } } },
          ],
        }
      : {};

    const [items, totalItems] = await Promise.all([
      prisma.discussionComment.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          user: { select: { id: true, name: true, username: true } },
          discussion: { select: { id: true, title: true } },
          _count: { select: { interactions: true, replies: true } },
        },
      }),
      prisma.discussionComment.count({ where }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        items: items.map((c) => ({
          id: c.id,
          discussionId: c.discussionId,
          discussionTitle: c.discussion.title,
          parentCommentId: c.parentCommentId,
          content: c.content,
          containsSpoilers: c.containsSpoilers,
          likesCount: c._count.interactions,
          repliesCount: c._count.replies,
          createdAt: c.createdAt.toISOString(),
          author: c.user,
        })),
        page,
        pageSize: limit,
        totalItems,
        totalPages: Math.max(1, Math.ceil(totalItems / limit)),
      },
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/moderation/comments/:commentId', async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const commentId = String(req.params.commentId || '').trim();
    const reason =
      typeof req.query.reason === 'string' && req.query.reason.trim()
        ? req.query.reason.trim().slice(0, 200)
        : 'Removed by moderator';

    const existing = await prisma.discussionComment.findUnique({
      where: { id: commentId },
      select: { id: true, userId: true, discussionId: true, content: true },
    });

    if (!existing) {
      throw new ApiError(404, 'COMMENT_NOT_FOUND', 'Comment not found.');
    }

    await prisma.$transaction(async (tx) => {
      await tx.discussionComment.delete({ where: { id: commentId } });
      await recordAdminAudit(tx, {
        adminId: req.authUser!.id,
        actionType: 'COMMENT_REMOVED',
        targetEntity: 'COMMENT',
        targetId: commentId,
        metadata: {
          authorId: existing.userId,
          discussionId: existing.discussionId,
          preview: existing.content.slice(0, 120),
          reason,
        },
      });
    });

    res.status(200).json({
      success: true,
      data: { deleted: true, commentId },
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// 4. FEATURED PLATFORM CONTENT MANAGEMENT
// ============================================================================
const createFeaturedSchema = z.object({
  tmdbId: z.number().int().positive('tmdbId must be a positive integer.'),
  mediaType: z.enum(['MOVIE', 'TV', 'movie', 'tv']),
  title: z.string().trim().min(1, 'Title is required.').max(200),
  section: z
    .enum(['FEATURED_HERO', 'HOMEPAGE_SPOTLIGHT', 'CURATED_COLLECTION'])
    .default('HOMEPAGE_SPOTLIGHT'),
  editorialLabel: z.string().trim().max(80).nullable().optional(),
  collectionName: z.string().trim().max(100).nullable().optional(),
  priority: z.number().int().min(0).max(1000).default(0),
  isActive: z.boolean().default(true),
});

const patchFeaturedSchema = z
  .object({
    editorialLabel: z.string().trim().max(80).nullable().optional(),
    collectionName: z.string().trim().max(100).nullable().optional(),
    priority: z.number().int().min(0).max(1000).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((d) => Object.keys(d).length > 0, { message: 'Provide at least one field to update.' });

adminRouter.get('/featured', async (_req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const items = await prisma.featuredTitle.findMany({
      orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }],
      include: {
        createdBy: { select: { id: true, name: true, username: true } },
      },
    });

    res.status(200).json({
      success: true,
      data: {
        items: items.map((item) => ({
          id: item.id,
          tmdbId: item.tmdbId,
          mediaType: toClientMediaType(item.mediaType),
          title: item.title,
          section: item.section,
          editorialLabel: item.editorialLabel,
          collectionName: item.collectionName,
          priority: item.priority,
          isActive: item.isActive,
          createdAt: item.createdAt.toISOString(),
          createdBy: item.createdBy,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/featured', async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const body = parseBody(createFeaturedSchema, req.body);
    const mediaType = parseMediaType(body.mediaType);

    const existing = await prisma.featuredTitle.findUnique({
      where: {
        tmdbId_mediaType_section: {
          tmdbId: body.tmdbId,
          mediaType,
          section: body.section,
        },
      },
      select: { id: true },
    });

    if (existing) {
      throw new ApiError(
        409,
        'FEATURED_ALREADY_EXISTS',
        'This title is already featured in the selected section.'
      );
    }

    const created = await prisma.$transaction(async (tx) => {
      const row = await tx.featuredTitle.create({
        data: {
          tmdbId: body.tmdbId,
          mediaType,
          title: body.title,
          section: body.section,
          editorialLabel: body.editorialLabel ?? null,
          collectionName: body.collectionName ?? null,
          priority: body.priority,
          isActive: body.isActive,
          createdById: req.authUser!.id,
        },
        include: {
          createdBy: { select: { id: true, name: true, username: true } },
        },
      });

      await recordAdminAudit(tx, {
        adminId: req.authUser!.id,
        actionType: 'FEATURED_TITLE_ADDED',
        targetEntity: 'FEATURED_TITLE',
        targetId: row.id,
        metadata: {
          tmdbId: row.tmdbId,
          mediaType: row.mediaType,
          title: row.title,
          section: row.section,
        },
      });

      return row;
    });

    res.status(201).json({
      success: true,
      data: {
        item: {
          id: created.id,
          tmdbId: created.tmdbId,
          mediaType: toClientMediaType(created.mediaType),
          title: created.title,
          section: created.section,
          editorialLabel: created.editorialLabel,
          collectionName: created.collectionName,
          priority: created.priority,
          isActive: created.isActive,
          createdAt: created.createdAt.toISOString(),
          createdBy: created.createdBy,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/featured/:id', async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const id = String(req.params.id || '').trim();
    const body = parseBody(patchFeaturedSchema, req.body);

    const existing = await prisma.featuredTitle.findUnique({ where: { id } });
    if (!existing) {
      throw new ApiError(404, 'FEATURED_NOT_FOUND', 'Featured title entry not found.');
    }

    const updated = await prisma.$transaction(async (tx) => {
      const row = await tx.featuredTitle.update({
        where: { id },
        data: {
          ...(body.editorialLabel !== undefined ? { editorialLabel: body.editorialLabel } : {}),
          ...(body.collectionName !== undefined ? { collectionName: body.collectionName } : {}),
          ...(body.priority !== undefined ? { priority: body.priority } : {}),
          ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
        },
        include: {
          createdBy: { select: { id: true, name: true, username: true } },
        },
      });

      await recordAdminAudit(tx, {
        adminId: req.authUser!.id,
        actionType: 'FEATURED_TITLE_UPDATED',
        targetEntity: 'FEATURED_TITLE',
        targetId: id,
        metadata: { title: row.title, isActive: row.isActive, priority: row.priority },
      });

      return row;
    });

    res.status(200).json({
      success: true,
      data: {
        item: {
          id: updated.id,
          tmdbId: updated.tmdbId,
          mediaType: toClientMediaType(updated.mediaType),
          title: updated.title,
          section: updated.section,
          editorialLabel: updated.editorialLabel,
          collectionName: updated.collectionName,
          priority: updated.priority,
          isActive: updated.isActive,
          createdAt: updated.createdAt.toISOString(),
          createdBy: updated.createdBy,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/featured/:id', async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const id = String(req.params.id || '').trim();

    const existing = await prisma.featuredTitle.findUnique({ where: { id } });
    if (!existing) {
      throw new ApiError(404, 'FEATURED_NOT_FOUND', 'Featured title entry not found.');
    }

    await prisma.$transaction(async (tx) => {
      await tx.featuredTitle.delete({ where: { id } });
      await recordAdminAudit(tx, {
        adminId: req.authUser!.id,
        actionType: 'FEATURED_TITLE_REMOVED',
        targetEntity: 'FEATURED_TITLE',
        targetId: id,
        metadata: { tmdbId: existing.tmdbId, title: existing.title, section: existing.section },
      });
    });

    res.status(200).json({
      success: true,
      data: { deleted: true, id },
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// 5. LOCALLY MANAGED EDITORIAL & ANNOUNCEMENTS
// ============================================================================
const createEditorialSchema = z.object({
  kind: z.enum(['ANNOUNCEMENT', 'EDITORIAL_NOTE']).default('ANNOUNCEMENT'),
  title: z.string().trim().min(3, 'Title must be at least 3 characters.').max(180),
  summary: z.string().trim().min(5, 'Summary must be at least 5 characters.').max(2000),
  category: z.string().trim().min(2).max(60).default('Platform Update'),
  isPublished: z.boolean().default(true),
});

const patchEditorialSchema = z
  .object({
    title: z.string().trim().min(3).max(180).optional(),
    summary: z.string().trim().min(5).max(2000).optional(),
    category: z.string().trim().min(2).max(60).optional(),
    isPublished: z.boolean().optional(),
  })
  .refine((d) => Object.keys(d).length > 0, { message: 'Provide at least one field to update.' });

adminRouter.get('/editorial', async (_req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const items = await prisma.editorialEntry.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        createdBy: { select: { id: true, name: true, username: true } },
      },
    });

    res.status(200).json({
      success: true,
      data: {
        items: items.map((e) => ({
          id: e.id,
          kind: e.kind,
          title: e.title,
          summary: e.summary,
          category: e.category,
          isPublished: e.isPublished,
          createdAt: e.createdAt.toISOString(),
          updatedAt: e.updatedAt.toISOString(),
          createdBy: e.createdBy,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/editorial', async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const body = parseBody(createEditorialSchema, req.body);

    const created = await prisma.$transaction(async (tx) => {
      const row = await tx.editorialEntry.create({
        data: {
          kind: body.kind,
          title: body.title,
          summary: body.summary,
          category: body.category,
          isPublished: body.isPublished,
          createdById: req.authUser!.id,
        },
        include: {
          createdBy: { select: { id: true, name: true, username: true } },
        },
      });

      await recordAdminAudit(tx, {
        adminId: req.authUser!.id,
        actionType: 'EDITORIAL_CREATED',
        targetEntity: 'EDITORIAL',
        targetId: row.id,
        metadata: { kind: row.kind, title: row.title },
      });

      return row;
    });

    res.status(201).json({
      success: true,
      data: {
        item: {
          id: created.id,
          kind: created.kind,
          title: created.title,
          summary: created.summary,
          category: created.category,
          isPublished: created.isPublished,
          createdAt: created.createdAt.toISOString(),
          updatedAt: created.updatedAt.toISOString(),
          createdBy: created.createdBy,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/editorial/:id', async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const id = String(req.params.id || '').trim();
    const body = parseBody(patchEditorialSchema, req.body);

    const existing = await prisma.editorialEntry.findUnique({ where: { id } });
    if (!existing) {
      throw new ApiError(404, 'EDITORIAL_NOT_FOUND', 'Editorial entry not found.');
    }

    const updated = await prisma.$transaction(async (tx) => {
      const row = await tx.editorialEntry.update({
        where: { id },
        data: {
          ...(body.title !== undefined ? { title: body.title } : {}),
          ...(body.summary !== undefined ? { summary: body.summary } : {}),
          ...(body.category !== undefined ? { category: body.category } : {}),
          ...(body.isPublished !== undefined ? { isPublished: body.isPublished } : {}),
        },
        include: {
          createdBy: { select: { id: true, name: true, username: true } },
        },
      });

      await recordAdminAudit(tx, {
        adminId: req.authUser!.id,
        actionType: 'EDITORIAL_UPDATED',
        targetEntity: 'EDITORIAL',
        targetId: id,
        metadata: { title: row.title, isPublished: row.isPublished },
      });

      return row;
    });

    res.status(200).json({
      success: true,
      data: {
        item: {
          id: updated.id,
          kind: updated.kind,
          title: updated.title,
          summary: updated.summary,
          category: updated.category,
          isPublished: updated.isPublished,
          createdAt: updated.createdAt.toISOString(),
          updatedAt: updated.updatedAt.toISOString(),
          createdBy: updated.createdBy,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/editorial/:id', async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const id = String(req.params.id || '').trim();

    const existing = await prisma.editorialEntry.findUnique({ where: { id } });
    if (!existing) {
      throw new ApiError(404, 'EDITORIAL_NOT_FOUND', 'Editorial entry not found.');
    }

    await prisma.$transaction(async (tx) => {
      await tx.editorialEntry.delete({ where: { id } });
      await recordAdminAudit(tx, {
        adminId: req.authUser!.id,
        actionType: 'EDITORIAL_REMOVED',
        targetEntity: 'EDITORIAL',
        targetId: id,
        metadata: { title: existing.title },
      });
    });

    res.status(200).json({
      success: true,
      data: { deleted: true, id },
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// 6. AUDIT LOGS
// ============================================================================
adminRouter.get('/audit-logs', async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const { page, limit, skip } = parsePaginationQuery(req.query, 20);
    const actionType =
      typeof req.query.actionType === 'string' && req.query.actionType.trim()
        ? req.query.actionType.trim()
        : undefined;
    const targetEntity =
      typeof req.query.targetEntity === 'string' && req.query.targetEntity.trim()
        ? req.query.targetEntity.trim()
        : undefined;

    const where: Prisma.AdminAuditLogWhereInput = {
      ...(actionType ? { actionType } : {}),
      ...(targetEntity ? { targetEntity } : {}),
    };

    const [items, totalItems] = await Promise.all([
      prisma.adminAuditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          admin: { select: { id: true, name: true, username: true } },
        },
      }),
      prisma.adminAuditLog.count({ where }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        items: items.map((log) => ({
          id: log.id,
          actionType: log.actionType,
          targetEntity: log.targetEntity,
          targetId: log.targetId,
          metadata: log.metadata ?? null,
          createdAt: log.createdAt.toISOString(),
          admin: log.admin,
        })),
        page,
        pageSize: limit,
        totalItems,
        totalPages: Math.max(1, Math.ceil(totalItems / limit)),
      },
    });
  } catch (err) {
    next(err);
  }
});
