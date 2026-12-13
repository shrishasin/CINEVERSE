import { Router } from 'express';
import type { Discussion, DiscussionComment, User } from '@prisma/client';
import { z } from 'zod';
import { requirePrismaClient } from '../lib/prisma.js';
import { authenticateUser, optionalAuthenticateUser } from '../middleware/auth.js';
import { ApiError } from '../utils/errors.js';
import {
  computeInitials,
  parseDiscussionCategory,
  parseMediaType,
  parsePaginationQuery,
  parsePositiveIntParam,
  recordUserActivity,
  toClientDiscussionCategory,
  toClientMediaType,
} from '../utils/prismaMappers.js';

export const discussionsRouter = Router();

const createDiscussionSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters.').max(200),
  content: z.string().trim().min(5, 'Content must be at least 5 characters.').max(8000),
  category: z.string().trim().min(2).max(64).default('General Discussion'),
  tags: z.array(z.string().trim().min(1).max(32)).max(6).optional(),
  containsSpoilers: z.boolean().optional(),
  tmdbId: z.number().int().positive().nullable().optional(),
  mediaType: z.enum(['MOVIE', 'TV', 'movie', 'tv']).nullable().optional(),
  associatedTitleName: z.string().trim().max(200).nullable().optional(),
});

const patchDiscussionSchema = z
  .object({
    title: z.string().trim().min(3).max(200).optional(),
    content: z.string().trim().min(5).max(8000).optional(),
    category: z.string().trim().min(2).max(64).optional(),
    tags: z.array(z.string().trim().min(1).max(32)).max(6).optional(),
    containsSpoilers: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one discussion field to update.',
  });

const createCommentSchema = z.object({
  content: z.string().trim().min(1, 'Comment cannot be empty.').max(4000),
  parentCommentId: z.string().trim().min(1).nullable().optional(),
  containsSpoilers: z.boolean().optional(),
});

function parseBody<T>(schema: z.ZodType<T>, raw: unknown): T {
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new ApiError(
      400,
      'VALIDATION_ERROR',
      parsed.error.issues[0]?.message || 'Invalid request payload.'
    );
  }
  return parsed.data;
}

type DiscussionWithAuthorAndCounts = Discussion & {
  user: Pick<User, 'id' | 'name' | 'username' | 'avatar'>;
  _count: { comments: number };
};

function serializeDiscussion(d: DiscussionWithAuthorAndCounts, viewerId?: string) {
  const ageHours = Math.max(1, (Date.now() - d.createdAt.getTime()) / 3_600_000);
  const trendScore = Number(((d._count.comments * 3 + 10) / Math.pow(ageHours + 2, 0.45)).toFixed(2));

  return {
    id: d.id,
    title: d.title,
    content: d.content,
    category: toClientDiscussionCategory(d.category),
    tags: d.tags,
    containsSpoilers: d.containsSpoilers,
    tmdbId: d.tmdbId,
    mediaType: d.mediaType ? toClientMediaType(d.mediaType) : null,
    associatedTitleName: d.associatedTitleName,
    createdAt: d.createdAt.toISOString(),
    updatedAt: d.updatedAt.toISOString(),
    author: {
      id: d.user.id,
      name: d.user.name,
      username: d.user.username,
      avatar: d.user.avatar,
      avatarInitials: computeInitials(d.user.name),
    },
    commentCount: d._count.comments,
    trendScore,
    isOwner: Boolean(viewerId && d.userId === viewerId),
  };
}

type CommentWithMeta = DiscussionComment & {
  user: Pick<User, 'id' | 'name' | 'username' | 'avatar'>;
  interactions: { userId: string }[];
};

export interface SerializedCommentNode {
  id: string;
  discussionId: string;
  parentCommentId: string | null;
  content: string;
  containsSpoilers: boolean;
  createdAt: string;
  updatedAt: string;
  author: {
    id: string;
    name: string;
    username: string;
    avatar: string | null;
    avatarInitials: string;
  };
  likesCount: number;
  likedByMe: boolean;
  isOwner: boolean;
  replies: SerializedCommentNode[];
}

export function serializeCommentFlat(
  c: CommentWithMeta,
  viewerId?: string
): SerializedCommentNode {
  return {
    id: c.id,
    discussionId: c.discussionId,
    parentCommentId: c.parentCommentId,
    content: c.content,
    containsSpoilers: c.containsSpoilers,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
    author: {
      id: c.user.id,
      name: c.user.name,
      username: c.user.username,
      avatar: c.user.avatar,
      avatarInitials: computeInitials(c.user.name),
    },
    likesCount: c.interactions.length,
    likedByMe: Boolean(viewerId && c.interactions.some((i) => i.userId === viewerId)),
    isOwner: Boolean(viewerId && c.userId === viewerId),
    replies: [],
  };
}

function buildCommentTree(
  rows: CommentWithMeta[],
  viewerId?: string
): SerializedCommentNode[] {
  const byId = new Map<string, SerializedCommentNode>();
  const roots: SerializedCommentNode[] = [];

  for (const row of rows) {
    byId.set(row.id, serializeCommentFlat(row, viewerId));
  }

  for (const node of byId.values()) {
    if (node.parentCommentId && byId.has(node.parentCommentId)) {
      byId.get(node.parentCommentId)!.replies.push(node);
    } else {
      roots.push(node);
    }
  }

  return roots;
}

// Public list discussions
discussionsRouter.get('/', optionalAuthenticateUser, async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const { page, limit, skip } = parsePaginationQuery(req.query, 12);
    const sort = String(req.query.sort ?? 'trending');
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

    const category =
      typeof req.query.category === 'string' &&
      req.query.category.trim() !== '' &&
      req.query.category.trim().toLowerCase() !== 'all'
        ? parseDiscussionCategory(req.query.category)
        : undefined;

    const tmdbId = req.query.tmdbId ? parsePositiveIntParam(req.query.tmdbId, 'tmdbId') : undefined;
    const mediaType = req.query.mediaType ? parseMediaType(req.query.mediaType) : undefined;

    const where = {
      ...(category ? { category } : {}),
      ...(tmdbId ? { tmdbId } : {}),
      ...(mediaType ? { mediaType } : {}),
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: 'insensitive' as const } },
              { content: { contains: q, mode: 'insensitive' as const } },
              { associatedTitleName: { contains: q, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };

    const rows = await prisma.discussion.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, username: true, avatar: true } },
        _count: { select: { comments: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const serialized = rows.map((row) => serializeDiscussion(row, req.authUser?.id));
    if (sort === 'trending') {
      serialized.sort((a, b) => b.trendScore - a.trendScore || b.createdAt.localeCompare(a.createdAt));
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
  } catch (err) {
    next(err);
  }
});

// Public single discussion
discussionsRouter.get('/:discussionId', optionalAuthenticateUser, async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const discussionId = String(req.params.discussionId || '').trim();

    const row = await prisma.discussion.findUnique({
      where: { id: discussionId },
      include: {
        user: { select: { id: true, name: true, username: true, avatar: true } },
        _count: { select: { comments: true } },
      },
    });

    if (!row) {
      throw new ApiError(404, 'DISCUSSION_NOT_FOUND', 'Discussion not found.');
    }

    res.status(200).json({
      success: true,
      data: {
        discussion: serializeDiscussion(row, req.authUser?.id),
      },
    });
  } catch (err) {
    next(err);
  }
});

// Public comments & nested replies for a discussion
discussionsRouter.get('/:discussionId/comments', optionalAuthenticateUser, async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const discussionId = String(req.params.discussionId || '').trim();

    const exists = await prisma.discussion.findUnique({
      where: { id: discussionId },
      select: { id: true },
    });
    if (!exists) {
      throw new ApiError(404, 'DISCUSSION_NOT_FOUND', 'Discussion not found.');
    }

    const rows = await prisma.discussionComment.findMany({
      where: { discussionId },
      include: {
        user: { select: { id: true, name: true, username: true, avatar: true } },
        interactions: { select: { userId: true } },
      },
      orderBy: { createdAt: 'asc' },
    });

    const tree = buildCommentTree(rows, req.authUser?.id);
    res.status(200).json({
      success: true,
      data: {
        items: tree,
        totalComments: rows.length,
      },
    });
  } catch (err) {
    next(err);
  }
});

// Authenticated create discussion
discussionsRouter.post('/', authenticateUser, async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const body = parseBody(createDiscussionSchema, req.body);
    const category = parseDiscussionCategory(body.category);
    const mediaType = body.mediaType ? parseMediaType(body.mediaType) : null;
    const userId = req.authUser!.id;

    const created = await prisma.$transaction(async (tx) => {
      const discussion = await tx.discussion.create({
        data: {
          userId,
          title: body.title,
          content: body.content,
          category,
          tags: body.tags ?? [],
          containsSpoilers: body.containsSpoilers ?? false,
          tmdbId: body.tmdbId ?? null,
          mediaType,
          associatedTitleName: body.associatedTitleName ?? null,
        },
        include: {
          user: { select: { id: true, name: true, username: true, avatar: true } },
          _count: { select: { comments: true } },
        },
      });

      await recordUserActivity(tx, {
        userId,
        activityType: 'DISCUSSION',
        tmdbId: body.tmdbId ?? null,
        mediaType,
        metadata: {
          discussionId: discussion.id,
          title: body.title,
          ...(body.associatedTitleName ? { titleName: body.associatedTitleName } : {}),
        },
      });

      return discussion;
    });

    res.status(201).json({
      success: true,
      data: {
        discussion: serializeDiscussion(created, userId),
      },
    });
  } catch (err) {
    next(err);
  }
});

// Authenticated update discussion (owner only)
discussionsRouter.patch('/:discussionId', authenticateUser, async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const discussionId = String(req.params.discussionId || '').trim();
    const body = parseBody(patchDiscussionSchema, req.body);

    const existing = await prisma.discussion.findUnique({
      where: { id: discussionId },
      select: { id: true, userId: true },
    });

    if (!existing) {
      throw new ApiError(404, 'DISCUSSION_NOT_FOUND', 'Discussion not found.');
    }

    if (existing.userId !== req.authUser!.id) {
      throw new ApiError(403, 'FORBIDDEN', 'You can only edit your own discussions.');
    }

    const updated = await prisma.discussion.update({
      where: { id: discussionId },
      data: {
        ...(body.title !== undefined ? { title: body.title } : {}),
        ...(body.content !== undefined ? { content: body.content } : {}),
        ...(body.category !== undefined ? { category: parseDiscussionCategory(body.category) } : {}),
        ...(body.tags !== undefined ? { tags: body.tags } : {}),
        ...(body.containsSpoilers !== undefined ? { containsSpoilers: body.containsSpoilers } : {}),
      },
      include: {
        user: { select: { id: true, name: true, username: true, avatar: true } },
        _count: { select: { comments: true } },
      },
    });

    res.status(200).json({
      success: true,
      data: {
        discussion: serializeDiscussion(updated, req.authUser!.id),
      },
    });
  } catch (err) {
    next(err);
  }
});

// Authenticated delete discussion (owner only)
discussionsRouter.delete('/:discussionId', authenticateUser, async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const discussionId = String(req.params.discussionId || '').trim();

    const existing = await prisma.discussion.findUnique({
      where: { id: discussionId },
      select: { id: true, userId: true },
    });

    if (!existing) {
      throw new ApiError(404, 'DISCUSSION_NOT_FOUND', 'Discussion not found.');
    }

    if (existing.userId !== req.authUser!.id) {
      throw new ApiError(403, 'FORBIDDEN', 'You can only delete your own discussions.');
    }

    await prisma.discussion.delete({ where: { id: discussionId } });

    res.status(200).json({
      success: true,
      data: { deleted: true, discussionId },
    });
  } catch (err) {
    next(err);
  }
});

// Authenticated create comment or nested reply
discussionsRouter.post('/:discussionId/comments', authenticateUser, async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const discussionId = String(req.params.discussionId || '').trim();
    const body = parseBody(createCommentSchema, req.body);
    const userId = req.authUser!.id;

    const discussion = await prisma.discussion.findUnique({
      where: { id: discussionId },
      select: { id: true },
    });
    if (!discussion) {
      throw new ApiError(404, 'DISCUSSION_NOT_FOUND', 'Discussion not found.');
    }

    if (body.parentCommentId) {
      const parent = await prisma.discussionComment.findUnique({
        where: { id: body.parentCommentId },
        select: { id: true, discussionId: true },
      });
      if (!parent) {
        throw new ApiError(404, 'PARENT_COMMENT_NOT_FOUND', 'Parent comment not found.');
      }
      if (parent.discussionId !== discussionId) {
        throw new ApiError(
          400,
          'INVALID_PARENT_COMMENT',
          'Parent comment does not belong to this discussion.'
        );
      }
    }

    const created = await prisma.discussionComment.create({
      data: {
        discussionId,
        userId,
        parentCommentId: body.parentCommentId ?? null,
        content: body.content,
        containsSpoilers: body.containsSpoilers ?? false,
      },
      include: {
        user: { select: { id: true, name: true, username: true, avatar: true } },
        interactions: { select: { userId: true } },
      },
    });

    res.status(201).json({
      success: true,
      data: {
        comment: serializeCommentFlat(created, userId),
      },
    });
  } catch (err) {
    next(err);
  }
});
