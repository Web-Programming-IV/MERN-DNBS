import mongoose from 'mongoose';
import { env } from './env.js';

let lastError = null;
let lastAttemptAt = null;

const READY_STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

export async function connectDatabase() {
  lastAttemptAt = new Date().toISOString();
  try {
    await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 5000,
    });
    lastError = null;
    console.log(`[DB] Connected to MongoDB (${mongoose.connection.name})`);
    return true;
  } catch (error) {
    lastError = error.message;
    console.error(`[DB] MongoDB connection failed: ${error.message}`);
    console.error('[DB] Server will continue running so non-DB endpoints remain inspectable. Configure MONGODB_URI in backend/.env and ensure MongoDB is running.');
    return false;
  }
}

export function getDatabaseStatus() {
  const stateCode = mongoose.connection.readyState;
  const maskedUri = env.mongoUri.replace(/\/\/([^@/]+)@/, '//***:***@');
  return {
    status: READY_STATE_LABELS[stateCode] || 'unknown',
    connected: stateCode === 1,
    databaseName: stateCode === 1 ? mongoose.connection.name : null,
    host: stateCode === 1 ? mongoose.connection.host : null,
    uriPreview: maskedUri,
    lastAttemptAt,
    lastError,
  };
}

export function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}
