import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import { Pool } from 'pg';
import { env } from '../config/env.js';
import { ApiError } from '../utils/errors.js';

export interface DatabaseHealthStatus {
  configured: boolean;
  connected: boolean;
  status: 'connected' | 'disconnected' | 'unconfigured';
  latencyMs?: number;
}

declare global {
  var __cineversePgPool: Pool | undefined;
  var __cineversePrisma: PrismaClient | undefined;
}

function resolveSslConfig(connectionString: string): boolean | { rejectUnauthorized: boolean } | undefined {
  const lower = connectionString.toLowerCase();
  const isLocal = lower.includes('localhost') || lower.includes('127.0.0.1');
  if (isLocal && !lower.includes('sslmode=require')) {
    return undefined;
  }
  // Neon PostgreSQL requires TLS/SSL in production and serverless pools
  return { rejectUnauthorized: true };
}

export function getPrismaClient(): PrismaClient | null {
  if (!env.databaseConfigured) {
    return null;
  }

  if (globalThis.__cineversePrisma) {
    return globalThis.__cineversePrisma;
  }

  const pool =
    globalThis.__cineversePgPool ??
    new Pool({
      connectionString: env.databaseUrl,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 8_000,
      ssl: resolveSslConfig(env.databaseUrl),
    });

  if (env.nodeEnv !== 'production') {
    globalThis.__cineversePgPool = pool;
  }

  const adapter = new PrismaPg(pool);
  const client = new PrismaClient({
    adapter,
    log: env.nodeEnv === 'development' ? ['error', 'warn'] : ['error'],
  });

  if (env.nodeEnv !== 'production') {
    globalThis.__cineversePrisma = client;
  }

  return client;
}

export function requirePrismaClient(): PrismaClient {
  const client = getPrismaClient();
  if (!client) {
    throw new ApiError(503, 'DATABASE_UNAVAILABLE', 'Database service is not configured.');
  }
  return client;
}

export async function checkDatabaseHealth(): Promise<DatabaseHealthStatus> {
  const prisma = getPrismaClient();
  if (!prisma) {
    return {
      configured: false,
      connected: false,
      status: 'unconfigured',
    };
  }

  const start = Date.now();
  try {
    await prisma.$queryRawUnsafe('SELECT 1');
    return {
      configured: true,
      connected: true,
      status: 'connected',
      latencyMs: Date.now() - start,
    };
  } catch (err) {
    console.error('[Database Health Check Error]', err instanceof Error ? err.message : 'Unknown error');
    return {
      configured: true,
      connected: false,
      status: 'disconnected',
    };
  }
}

export async function shutdownDatabase(): Promise<void> {
  try {
    if (globalThis.__cineversePrisma) {
      await globalThis.__cineversePrisma.$disconnect();
      globalThis.__cineversePrisma = undefined;
    }
    if (globalThis.__cineversePgPool) {
      await globalThis.__cineversePgPool.end();
      globalThis.__cineversePgPool = undefined;
    }
  } catch (err) {
    console.error('[Database Shutdown Error]', err instanceof Error ? err.message : 'Unknown error');
  }
}

/**
 * Application-level rating invariant matching PostgreSQL schema rating domain (1..10).
 */
export function assertValidRating(rating: number): number {
  if (!Number.isInteger(rating) || rating < 1 || rating > 10) {
    throw new RangeError('Rating must be an integer between 1 and 10.');
  }
  return rating;
}
