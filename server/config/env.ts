import dotenv from 'dotenv';

dotenv.config();

function normalizeTmdbCredential(raw: string): string {
  return raw
    .trim()
    .replace(/^['"]|['"]$/g, '')
    .replace(/^Bearer\s+/i, '')
    .replace(/[\r\n]+/g, '')
    .trim();
}

const rawReadToken = normalizeTmdbCredential(process.env.TMDB_API_READ_ACCESS_TOKEN ?? '');
const rawApiKey = normalizeTmdbCredential(process.env.TMDB_API_KEY ?? '');
const rawToken = rawReadToken || rawApiKey;

const isPlaceholderTmdb =
  !rawToken ||
  rawToken === 'your_tmdb_v4_read_access_token_here' ||
  rawToken === 'your_tmdb_api_key_here';

export type TmdbAuthMode = 'v4_bearer' | 'v3_api_key';

function detectTmdbAuthMode(credential: string): TmdbAuthMode {
  // TMDB v3 API keys are 32-character hex strings; v4 Read Access Tokens are 3-segment JWTs
  if (/^[a-f0-9]{32}$/i.test(credential)) {
    return 'v3_api_key';
  }
  return 'v4_bearer';
}

const tmdbAuthMode = detectTmdbAuthMode(rawToken);
const rawBaseUrl = (
  process.env.TMDB_API_BASE_URL?.trim() || 'https://api.themoviedb.org/3'
).replace(/\/+$/, '');
const rawDbUrl = process.env.DATABASE_URL?.trim() ?? '';
const rawDirectUrl = process.env.DIRECT_URL?.trim() ?? '';
const rawAccessSecret = process.env.JWT_ACCESS_SECRET?.trim() ?? '';
const rawRefreshSecret = process.env.JWT_REFRESH_SECRET?.trim() ?? '';
function normalizeOriginList(rawValues: (string | undefined)[]): string[] {
  const normalized = new Set<string>();
  for (const raw of rawValues) {
    if (!raw) continue;
    const unquotedWhole = raw.trim().replace(/^['"]|['"]$/g, '');
    for (const part of unquotedWhole.split(',')) {
      const cleaned = part
        .trim()
        .replace(/^['"]|['"]$/g, '')
        .replace(/[\r\n]+/g, '')
        .replace(/\/+$/, '');
      if (!cleaned) continue;
      try {
        normalized.add(new URL(cleaned).origin.toLowerCase());
      } catch {
        normalized.add(cleaned.toLowerCase());
      }
    }
  }
  return Array.from(normalized);
}

const parsedFrontendOrigins = normalizeOriginList([
  process.env.FRONTEND_URL,
  process.env.FRONTEND_ORIGIN,
]);

if (isPlaceholderTmdb) {
  throw new Error(
    'Missing or placeholder TMDB_API_READ_ACCESS_TOKEN (or TMDB_API_KEY) in backend environment variables. Configure .env before starting the server.'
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
  frontendOrigins:
    parsedFrontendOrigins.length > 0 ? parsedFrontendOrigins : ['http://localhost:5173'],
  databaseUrl,
  directUrl,
  databaseConfigured: Boolean(databaseUrl),
  jwtAccessSecret: rawAccessSecret,
  jwtRefreshSecret: rawRefreshSecret,
  accessTokenExpiresIn: '15m' as const,
  refreshTokenDays: 7,
  jwtConfigured: Boolean(rawAccessSecret && rawRefreshSecret),
  tmdbToken: rawToken,
  tmdbAuthMode,
  tmdbBaseUrl: rawBaseUrl,
  tmdbTimeoutMs: Number(process.env.TMDB_TIMEOUT_MS) || 9000,
};
