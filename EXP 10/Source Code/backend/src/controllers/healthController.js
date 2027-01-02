import mongoose from 'mongoose';
import { connectDatabase, getDatabaseStatus, isDatabaseConnected } from '../config/db.js';
import { env } from '../config/env.js';
import { getSocketStatus } from '../socket/socketServer.js';

export function getHealth(_req, res) {
  const db = getDatabaseStatus();
  const mem = process.memoryUsage();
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
      memoryRssMb: Math.round(mem.rss / 1024 / 1024),
    },
  });
}

export function getReadiness(_req, res) {
  const ready = isDatabaseConnected();
  const db = getDatabaseStatus();
  res.status(ready ? 200 : 503).json({
    success: ready,
    status: ready ? 'ready' : 'unavailable',
    databaseConnected: ready,
    databaseName: db.databaseName,
    timestamp: new Date().toISOString(),
  });
}

export async function retryDatabase(_req, res) {
  if (env.isProduction && isDatabaseConnected()) {
    const db = getDatabaseStatus();
    return res.status(200).json({
      success: true,
      message: `Connected to MongoDB database "${db.databaseName}".`,
      database: db,
    });
  }
  const connected = await connectDatabase();
  const db = getDatabaseStatus();
  res.status(connected ? 200 : 503).json({
    success: connected,
    message: connected
      ? `Connected to MongoDB database "${db.databaseName}".`
      : env.isProduction
        ? 'Unable to connect to MongoDB Atlas.'
        : `Unable to connect to MongoDB: ${db.lastError || 'Check MONGODB_URI in backend/.env.'}`,
    database: db,
  });
}
