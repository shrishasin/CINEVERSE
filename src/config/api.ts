function resolveApiBaseUrl(): string {
  const raw = (
    import.meta.env.VITE_API_BASE_URL ||
    import.meta.env.VITE_API_URL ||
    '/api'
  )
    .trim()
    .replace(/^['"]|['"]$/g, '')
    .replace(/\/+$/, '');

  if (!raw) {
    return '/api';
  }

  // If a full backend origin (e.g. https://cineverse-api.onrender.com) is provided without /api, append /api
  if (/^https?:\/\//i.test(raw) && !raw.endsWith('/api')) {
    return `${raw}/api`;
  }

  return raw;
}

export const API_BASE = resolveApiBaseUrl();

if (
  typeof window !== 'undefined' &&
  API_BASE === '/api' &&
  window.location.hostname !== 'localhost' &&
  window.location.hostname !== '127.0.0.1'
) {
  console.warn(
    '[CINEVERSE] VITE_API_BASE_URL is not set for production; requests to /api may hit the static frontend host unless proxied.'
  );
}
