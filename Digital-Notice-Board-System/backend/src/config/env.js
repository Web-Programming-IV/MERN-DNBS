import 'dotenv/config';

const jwtSecret = process.env.JWT_SECRET || '';
const isProduction = process.env.NODE_ENV === 'production';

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/mern_programming_lab',
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientOrigins: (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
};

export function validateEnv() {
  const warnings = [];
  if (!process.env.MONGODB_URI) {
    warnings.push('MONGODB_URI is not set. Using default local URI (mongodb://127.0.0.1:27017/mern_programming_lab).');
  }
  if (!env.jwtSecret) {
    if (isProduction) {
      throw new Error('JWT_SECRET must be set in production.');
    }
    warnings.push('JWT_SECRET is not set. Set a 32+ character secret in backend/.env before using authentication.');
  } else if (env.jwtSecret.length < 32) {
    warnings.push('JWT_SECRET is shorter than 32 characters. Use a stronger random secret.');
  }
  return warnings;
}
