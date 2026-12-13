import dotenv from 'dotenv';

dotenv.config();

const rawToken = process.env.TMDB_API_READ_ACCESS_TOKEN?.trim() ?? '';
const rawBaseUrl = (
  process.env.TMDB_API_BASE_URL?.trim() || 'https://api.themoviedb.org/3'
).replace(/\/+$/, '');
const rawDbUrl = process.env.DATABASE_URL?.trim() ?? '';
const rawDirectUrl = process.env.DIRECT_URL?.trim() ?? '';
const rawAccessSecret = process.env.JWT_ACCESS_SECRET?.trim() ?? '';
const rawRefreshSecret = process.env.JWT_REFRESH_SECRET?.trim() ?? '';
const rawFrontendOrigins = [
  process.env.FRONTEND_URL?.trim(),
  process.env.FRONTEND_ORIGIN?.trim(),
]
  .filter((v): v is string => Boolean(v))
  .join(',');

if (!rawToken) {
  throw new Error(
    'Missing TMDB_API_READ_ACCESS_TOKEN in backend environment variables. Configure .env before starting the server.'
  );
}

// Enforce strictly official TMDB base URL to prevent accidental SSRF misconfiguration
if (!rawBaseUrl.startsWith('https://api.themoviedb.org/')) {
  throw new Error(
    `Invalid TMDB_API_BASE_URL: "${rawBaseUrl}". Must point to https://api.themoviedb.org/...`
  );
}

function validatePostgresUrl(url: string, name: string): string {
  if (!url) return '';
  if (!url.startsWith('postgres://') && !url.startsWith('postgresql://')) {
    throw new Error(`Invalid ${name}: must start with "postgresql://" or "postgres://".`);
  }
  return url;
}

const databaseUrl = validatePostgresUrl(rawDbUrl, 'DATABASE_URL');
const directUrl = validatePostgresUrl(rawDirectUrl, 'DIRECT_URL');

if (!databaseUrl) {
  throw new Error(
    'Missing DATABASE_URL in backend environment variables. Configure Neon PostgreSQL before starting the server.'
  );
}

if (!rawAccessSecret || rawAccessSecret.length < 32) {
  throw new Error(
    'Missing or weak JWT_ACCESS_SECRET in backend environment variables (minimum 32 characters required).'
  );
}

if (!rawRefreshSecret || rawRefreshSecret.length < 32) {
  throw new Error(
    'Missing or weak JWT_REFRESH_SECRET in backend environment variables (minimum 32 characters required).'
  );
}

if (rawAccessSecret === rawRefreshSecret) {
  throw new Error(
    'JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be distinct cryptographic secrets.'
  );
}

const rawNodeEnv = process.env.NODE_ENV?.trim() || 'development';
const nodeEnv = ['development', 'production', 'test'].includes(rawNodeEnv)
  ? rawNodeEnv
  : 'development';

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv,
  frontendOrigins: Array.from(
    new Set(
      (rawFrontendOrigins || 'http://localhost:5173')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    )
  ),
  databaseUrl,
  directUrl,
  databaseConfigured: Boolean(databaseUrl),
  jwtAccessSecret: rawAccessSecret,
  jwtRefreshSecret: rawRefreshSecret,
  accessTokenExpiresIn: '15m' as const,
  refreshTokenDays: 7,
  jwtConfigured: Boolean(rawAccessSecret && rawRefreshSecret),
  tmdbToken: rawToken,
  tmdbBaseUrl: rawBaseUrl,
  tmdbTimeoutMs: Number(process.env.TMDB_TIMEOUT_MS) || 9000,
};
