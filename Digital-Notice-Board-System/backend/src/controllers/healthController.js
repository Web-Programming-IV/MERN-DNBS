import mongoose from 'mongoose';
import { connectDatabase, getDatabaseStatus } from '../config/db.js';
import { env } from '../config/env.js';
import { getSocketStatus } from '../socket/socketServer.js';

export function getHealth(_req, res) {
  const db = getDatabaseStatus();
  res.status(200).json({
    success: true,
    service: 'Digital Notice Board System API',
    status: 'ok',
    environment: env.nodeEnv,
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    database: db,
    realtime: getSocketStatus(),
    runtime: {
      nodeVersion: process.version,
      mongooseVersion: mongoose.version,
    },
  });
}

export async function retryDatabase(_req, res) {
  const connected = await connectDatabase();
  const db = getDatabaseStatus();
  res.status(connected ? 200 : 503).json({
    success: connected,
    message: connected
      ? `Connected to MongoDB database "${db.databaseName}".`
      : `Unable to connect to MongoDB: ${db.lastError || 'Check MONGODB_URI in backend/.env.'}`,
    database: db,
  });
}
