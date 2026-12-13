import type { NextFunction, Request, Response } from 'express';
import type { UserRole } from '@prisma/client';
import { requirePrismaClient } from '../lib/prisma.js';
import { ApiError } from '../utils/errors.js';
import { verifyAccessToken } from '../utils/tokens.js';

export interface AuthenticatedUser {
  id: string;
  email: string;
  username: string;
  name: string;
  role: UserRole;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      authUser?: AuthenticatedUser;
    }
  }
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return null;
  }
  const token = header.slice('Bearer '.length).trim();
  return token || null;
}

export async function authenticateUser(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      throw new ApiError(401, 'UNAUTHORIZED', 'Authentication required.');
    }

    const payload = verifyAccessToken(token);
    const prisma = requirePrismaClient();

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        username: true,
        name: true,
        role: true,
        status: true,
      },
    });

    if (!user) {
      throw new ApiError(401, 'UNAUTHORIZED', 'Authenticated user record not found.');
    }

    if (user.status === 'SUSPENDED') {
      throw new ApiError(
        403,
        'ACCOUNT_SUSPENDED',
        'Your account has been suspended by an administrator.'
      );
    }

    req.authUser = {
      id: user.id,
      email: user.email,
      username: user.username,
      name: user.name,
      role: user.role,
    };
    next();
  } catch (err) {
    next(err);
  }
}

export async function optionalAuthenticateUser(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      req.authUser = undefined;
      next();
      return;
    }

    const payload = verifyAccessToken(token);
    const prisma = requirePrismaClient();
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        username: true,
        name: true,
        role: true,
        status: true,
      },
    });

    req.authUser =
      user && user.status !== 'SUSPENDED'
        ? {
            id: user.id,
            email: user.email,
            username: user.username,
            name: user.name,
            role: user.role,
          }
        : undefined;
    next();
  } catch {
    req.authUser = undefined;
    next();
  }
}

export function requireAdmin(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  if (!req.authUser) {
    next(new ApiError(401, 'UNAUTHORIZED', 'Authentication required.'));
    return;
  }

  if (req.authUser.role !== 'ADMIN') {
    next(new ApiError(403, 'FORBIDDEN', 'Administrator privileges required.'));
    return;
  }

  next();
}
