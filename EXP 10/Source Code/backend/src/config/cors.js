import { env } from './env.js';

function normalizeOrigin(value = '') {
  return String(value).trim().replace(/\/+$/, '');
}

export function isOriginAllowed(origin) {
  // Non-browser requests (curl, server-to-server health checks, mobile apps) have no Origin header
  if (!origin) return true;

  const normalized = normalizeOrigin(origin);
  if (env.clientOrigins.includes(normalized)) {
    return true;
  }

  // Optional Vercel preview deployment support when explicitly enabled
  if (env.allowVercelPreviews && /^https:\/\/[a-z0-9-]+(?:-[a-z0-9-]+)*\.vercel\.app$/i.test(normalized)) {
    return true;
  }

  return false;
}

export function createCorsOptions() {
  return {
    origin(origin, callback) {
      if (isOriginAllowed(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    maxAge: 86400,
  };
}
