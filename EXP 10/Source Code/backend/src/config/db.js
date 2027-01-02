import mongoose from 'mongoose';
import { env } from './env.js';

let lastError = null;
let lastAttemptAt = null;
let listenersAttached = false;

const READY_STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

function attachConnectionListeners() {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on('disconnected', () => {
    console.warn('[DB] MongoDB connection lost.');
  });
  mongoose.connection.on('reconnected', () => {
    lastError = null;
    console.log(`[DB] MongoDB reconnected (${mongoose.connection.name}).`);
  });
  mongoose.connection.on('error', (err) => {
    lastError = err.message;
    console.error('[DB] MongoDB runtime error:', err.message);
  });
}

function maskMongoUri(uri) {
  if (!uri) return 'not configured';
  if (env.isProduction) {
    try {
      const protocol = uri.startsWith('mongodb+srv://') ? 'mongodb+srv' : 'mongodb';
      const afterScheme = uri.replace(/^mongodb(\+srv)?:\/\//, '');
      const hostPart = afterScheme.includes('@') ? afterScheme.split('@')[1] : afterScheme;
      const cleanHost = hostPart.split('/')[0].split('?')[0];
      return `${protocol}://***:***@${cleanHost}`;
    } catch {
      return 'configured';
    }
  }
  return uri.replace(/\/\/([^@/]+)@/, '//***:***@');
}

export async function connectDatabase() {
  lastAttemptAt = new Date().toISOString();
  attachConnectionListeners();

  if (!env.mongoUri) {
    lastError = 'MONGODB_URI is not configured.';
    console.error(`[DB] ${lastError}`);
    return false;
  }

  try {
    await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: env.isProduction ? 10000 : 5000,
      maxPoolSize: 10,
      autoIndex: !env.isProduction || process.env.MONGOOSE_AUTO_INDEX === 'true',
    });
    lastError = null;
    console.log(`[DB] Connected to MongoDB (${mongoose.connection.name})`);
    return true;
  } catch (error) {
    lastError = error.message;
    console.error(`[DB] MongoDB connection failed: ${error.message}`);
    if (!env.isProduction) {
      console.error('[DB] Server will continue running so non-DB endpoints remain inspectable. Configure MONGODB_URI in backend/.env and ensure MongoDB is running.');
    }
    return false;
  }
}

export function getDatabaseStatus() {
  const stateCode = mongoose.connection.readyState;
  return {
    status: READY_STATE_LABELS[stateCode] || 'unknown',
    connected: stateCode === 1,
    databaseName: stateCode === 1 ? mongoose.connection.name : null,
    host: !env.isProduction && stateCode === 1 ? mongoose.connection.host : undefined,
    uriPreview: maskMongoUri(env.mongoUri),
    lastAttemptAt,
    lastError: env.isProduction && lastError ? 'Database connection unavailable.' : lastError,
  };
}

export function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}
