import 'dotenv/config';

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';
const jwtSecret = process.env.JWT_SECRET || '';

function parseOrigins(raw) {
  const fallback = isProduction ? '' : 'http://localhost:5173';
  return String(raw ?? fallback)
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

const PLACEHOLDER_SECRETS = new Set([
  'replace_with_a_strong_random_secret_at_least_32_characters',
  'your_jwt_secret',
  'changeme',
  'secret',
]);

export const env = {
  port: Number(process.env.PORT) || 5000,
  host: process.env.HOST || (isProduction ? '0.0.0.0' : '127.0.0.1'),
  nodeEnv,
  isProduction,
  mongoUri: process.env.MONGODB_URI || (isProduction ? '' : 'mongodb://127.0.0.1:27017/mern_programming_lab'),
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientOrigins: parseOrigins(process.env.CLIENT_ORIGIN),
  allowVercelPreviews: process.env.ALLOW_VERCEL_PREVIEWS === 'true',
  trustProxy: process.env.TRUST_PROXY === 'true' || isProduction,
};

export function validateEnv() {
  const warnings = [];
  const errors = [];

  if (!process.env.MONGODB_URI) {
    if (isProduction) {
      errors.push('MONGODB_URI must be set in production (use your MongoDB Atlas SRV connection string).');
    } else {
      warnings.push('MONGODB_URI is not set. Using default local URI (mongodb://127.0.0.1:27017/mern_programming_lab).');
    }
  }

  if (!env.jwtSecret) {
    if (isProduction) {
      errors.push('JWT_SECRET must be set in production.');
    } else {
      warnings.push('JWT_SECRET is not set. Set a 32+ character secret in backend/.env before using authentication.');
    }
  } else if (PLACEHOLDER_SECRETS.has(env.jwtSecret.toLowerCase())) {
    if (isProduction) {
      errors.push('JWT_SECRET uses an unsafe placeholder value. Generate a strong random secret.');
    } else {
      warnings.push('JWT_SECRET appears to be a placeholder value. Replace it with a strong random secret.');
    }
  } else if (env.jwtSecret.length < 32) {
    if (isProduction) {
      errors.push('JWT_SECRET must be at least 32 characters long in production.');
    } else {
      warnings.push('JWT_SECRET is shorter than 32 characters. Use a stronger random secret.');
    }
  }

  if (isProduction && env.clientOrigins.length === 0) {
    warnings.push('CLIENT_ORIGIN is not set in production. Cross-origin browser requests will be blocked by CORS.');
  }

  if (errors.length > 0) {
    throw new Error(`Invalid production environment configuration:\n- ${errors.join('\n- ')}`);
  }

  return warnings;
}
