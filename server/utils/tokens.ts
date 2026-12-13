import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import type { UserRole } from '@prisma/client';
import { env } from '../config/env.js';
import { ApiError } from './errors.js';

const TOKEN_ISSUER = 'cineverse-api';
const TOKEN_AUDIENCE = 'cineverse-web';

export interface AccessTokenPayload {
  sub: string;
  role: UserRole;
  type: 'access';
}

export interface RefreshTokenPayload {
  sub: string;
  jti: string;
  familyId: string;
  type: 'refresh';
}

export function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function generateFamilyId(): string {
  return crypto.randomUUID();
}

export function signAccessToken(userId: string, role: UserRole): string {
  const payload: AccessTokenPayload = {
    sub: userId,
    role,
    type: 'access',
  };
  return jwt.sign(payload, env.jwtAccessSecret, {
    expiresIn: env.accessTokenExpiresIn,
    issuer: TOKEN_ISSUER,
    audience: TOKEN_AUDIENCE,
  });
}

export function signRefreshToken(
  userId: string,
  familyId: string
): { token: string; tokenHash: string; expiresAt: Date } {
  const payload: RefreshTokenPayload = {
    sub: userId,
    jti: crypto.randomUUID(),
    familyId,
    type: 'refresh',
  };

  const token = jwt.sign(payload, env.jwtRefreshSecret, {
    expiresIn: `${env.refreshTokenDays}d`,
    issuer: TOKEN_ISSUER,
    audience: TOKEN_AUDIENCE,
  });

  const expiresAt = new Date(Date.now() + env.refreshTokenDays * 24 * 60 * 60 * 1000);

  return {
    token,
    tokenHash: hashToken(token),
    expiresAt,
  };
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  try {
    const decoded = jwt.verify(token, env.jwtAccessSecret, {
      issuer: TOKEN_ISSUER,
      audience: TOKEN_AUDIENCE,
    });

    if (
      typeof decoded !== 'object' ||
      decoded === null ||
      decoded.type !== 'access' ||
      typeof decoded.sub !== 'string' ||
      typeof decoded.role !== 'string'
    ) {
      throw new ApiError(401, 'INVALID_ACCESS_TOKEN', 'Invalid access token.');
    }

    return decoded as AccessTokenPayload;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err instanceof jwt.TokenExpiredError) {
      throw new ApiError(401, 'ACCESS_TOKEN_EXPIRED', 'Access token has expired.');
    }
    throw new ApiError(401, 'INVALID_ACCESS_TOKEN', 'Invalid access token.');
  }
}

export function verifyRefreshToken(token: string): RefreshTokenPayload {
  try {
    const decoded = jwt.verify(token, env.jwtRefreshSecret, {
      issuer: TOKEN_ISSUER,
      audience: TOKEN_AUDIENCE,
    });

    if (
      typeof decoded !== 'object' ||
      decoded === null ||
      decoded.type !== 'refresh' ||
      typeof decoded.sub !== 'string' ||
      typeof decoded.jti !== 'string' ||
      typeof decoded.familyId !== 'string'
    ) {
      throw new ApiError(401, 'INVALID_REFRESH_TOKEN', 'Invalid refresh token.');
    }

    return decoded as RefreshTokenPayload;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err instanceof jwt.TokenExpiredError) {
      throw new ApiError(401, 'REFRESH_TOKEN_EXPIRED', 'Refresh session has expired.');
    }
    throw new ApiError(401, 'INVALID_REFRESH_TOKEN', 'Invalid refresh token.');
  }
}
