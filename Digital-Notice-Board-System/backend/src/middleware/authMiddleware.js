import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { isDatabaseConnected } from '../config/db.js';
import { AppError } from './errorMiddleware.js';

export function requireDatabase(_req, _res, next) {
  if (!isDatabaseConnected()) {
    return next(
      new AppError(
        'MongoDB is currently disconnected. Check MONGODB_URI in backend/.env and retry.',
        503,
        { code: 'DB_DISCONNECTED' }
      )
    );
  }
  next();
}

export async function requireAuth(req, _res, next) {
  try {
    if (!env.jwtSecret) {
      return next(new AppError('JWT_SECRET is not configured on the server.', 503));
    }
    if (!isDatabaseConnected()) {
      return next(
        new AppError(
          'Database is not connected. Check MONGODB_URI in backend/.env.',
          503,
          { code: 'DB_DISCONNECTED' }
        )
      );
    }

    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    if (!token) {
      return next(new AppError('Please sign in to continue.', 401, { code: 'UNAUTHORIZED' }));
    }

    const decoded = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(decoded.sub).select(
      'name email role department registerNumber bio createdAt'
    );
    if (!user) {
      return next(
        new AppError('Your account session is no longer valid. Please sign in again.', 401, {
          code: 'UNAUTHORIZED',
        })
      );
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return next(new AppError('Your session has expired. Please sign in again.', 401, { code: 'TOKEN_EXPIRED' }));
    }
    if (error.name === 'JsonWebTokenError') {
      return next(new AppError('Invalid authentication token.', 401, { code: 'INVALID_TOKEN' }));
    }
    next(error);
  }
}

export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401, { code: 'UNAUTHORIZED' }));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError('You do not have permission to perform this action.', 403, {
          code: 'FORBIDDEN',
        })
      );
    }
    next();
  };
}
