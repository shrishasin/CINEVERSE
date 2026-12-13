import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { requirePrismaClient } from '../lib/prisma.js';
import { authenticateUser } from '../middleware/auth.js';
import { ApiError } from '../utils/errors.js';
import { serializeCommentFlat } from './discussions.routes.js';

export const commentsRouter = Router();

const patchCommentSchema = z
  .object({
    content: z.string().trim().min(1, 'Comment cannot be empty.').max(4000).optional(),
    containsSpoilers: z.boolean().optional(),
  })
  .refine((data) => data.content !== undefined || data.containsSpoilers !== undefined, {
    message: 'Provide content or containsSpoilers to update.',
  });

function parseBody<T>(schema: z.ZodType<T>, raw: unknown): T {
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new ApiError(
      400,
      'VALIDATION_ERROR',
      parsed.error.issues[0]?.message || 'Invalid comment payload.'
    );
  }
  return parsed.data;
}

commentsRouter.use(authenticateUser);

commentsRouter.patch('/:commentId', async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const commentId = String(req.params.commentId || '').trim();
    const body = parseBody(patchCommentSchema, req.body);

    const existing = await prisma.discussionComment.findUnique({
      where: { id: commentId },
      select: { id: true, userId: true },
    });

    if (!existing) {
      throw new ApiError(404, 'COMMENT_NOT_FOUND', 'Comment not found.');
    }

    if (existing.userId !== req.authUser!.id) {
      throw new ApiError(403, 'FORBIDDEN', 'You can only edit your own comments.');
    }

    const updated = await prisma.discussionComment.update({
      where: { id: commentId },
      data: {
        ...(body.content !== undefined ? { content: body.content } : {}),
        ...(body.containsSpoilers !== undefined ? { containsSpoilers: body.containsSpoilers } : {}),
      },
      include: {
        user: { select: { id: true, name: true, username: true, avatar: true } },
        interactions: { select: { userId: true } },
      },
    });

    res.status(200).json({
      success: true,
      data: {
        comment: serializeCommentFlat(updated, req.authUser!.id),
      },
    });
  } catch (err) {
    next(err);
  }
});

commentsRouter.delete('/:commentId', async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const commentId = String(req.params.commentId || '').trim();

    const existing = await prisma.discussionComment.findUnique({
      where: { id: commentId },
      select: { id: true, userId: true },
    });

    if (!existing) {
      throw new ApiError(404, 'COMMENT_NOT_FOUND', 'Comment not found.');
    }

    if (existing.userId !== req.authUser!.id) {
      throw new ApiError(403, 'FORBIDDEN', 'You can only delete your own comments.');
    }

    await prisma.discussionComment.delete({ where: { id: commentId } });

    res.status(200).json({
      success: true,
      data: { deleted: true, commentId },
    });
  } catch (err) {
    next(err);
  }
});

commentsRouter.post('/:commentId/interactions', async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const commentId = String(req.params.commentId || '').trim();
    const userId = req.authUser!.id;

    const commentExists = await prisma.discussionComment.findUnique({
      where: { id: commentId },
      select: { id: true },
    });
    if (!commentExists) {
      throw new ApiError(404, 'COMMENT_NOT_FOUND', 'Comment not found.');
    }

    const existing = await prisma.commentInteraction.findUnique({
      where: {
        userId_commentId_interactionType: {
          userId,
          commentId,
          interactionType: 'LIKE',
        },
      },
      select: { id: true },
    });

    if (existing) {
      throw new ApiError(409, 'DUPLICATE_INTERACTION', 'You have already liked this comment.');
    }

    await prisma.commentInteraction.create({
      data: { userId, commentId, interactionType: 'LIKE' },
    });

    const refreshed = await prisma.discussionComment.findUniqueOrThrow({
      where: { id: commentId },
      include: {
        user: { select: { id: true, name: true, username: true, avatar: true } },
        interactions: { select: { userId: true } },
      },
    });

    res.status(201).json({
      success: true,
      data: {
        comment: serializeCommentFlat(refreshed, userId),
      },
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      next(new ApiError(409, 'DUPLICATE_INTERACTION', 'You have already liked this comment.'));
      return;
    }
    next(err);
  }
});

commentsRouter.delete('/:commentId/interactions', async (req, res, next) => {
  try {
    const prisma = requirePrismaClient();
    const commentId = String(req.params.commentId || '').trim();
    const userId = req.authUser!.id;

    const deleted = await prisma.commentInteraction.deleteMany({
      where: { userId, commentId, interactionType: 'LIKE' },
    });

    const refreshed = await prisma.discussionComment.findUnique({
      where: { id: commentId },
      include: {
        user: { select: { id: true, name: true, username: true, avatar: true } },
        interactions: { select: { userId: true } },
      },
    });

    res.status(200).json({
      success: true,
      data: {
        removed: deleted.count > 0,
        comment: refreshed ? serializeCommentFlat(refreshed, userId) : null,
      },
    });
  } catch (err) {
    next(err);
  }
});
