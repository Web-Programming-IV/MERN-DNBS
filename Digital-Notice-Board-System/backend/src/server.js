import http from 'node:http';
import mongoose from 'mongoose';
import app from './app.js';
import { env, validateEnv } from './config/env.js';
import { connectDatabase } from './config/db.js';
import { closeSocketServer, initSocketServer } from './socket/socketServer.js';

async function startServer() {
  const warnings = validateEnv();
  for (const warning of warnings) {
    console.warn(`[ENV] ${warning}`);
  }

  await connectDatabase();

  const server = http.createServer(app);
  initSocketServer(server);

  server.listen(env.port, env.host, () => {
    const label = env.isProduction ? `${env.host}:${env.port}` : `http://localhost:${env.port}`;
    console.log(`[DNBS API] Running (${env.nodeEnv}) on ${label}`);
    console.log(`[DNBS API] Health check endpoint: /api/health`);
    console.log(`[DNBS API] Readiness check endpoint: /api/health/ready`);
    console.log(`[DNBS WS]  Socket.IO real-time gateway enabled`);
    if (env.clientOrigins.length > 0) {
      console.log(`[DNBS CORS] Allowed origins: ${env.clientOrigins.join(', ')}`);
    }
  });

  const shutdown = async (signal) => {
    console.log(`\n[DNBS API] Received ${signal}. Shutting down gracefully...`);
    await closeSocketServer();
    server.close(async () => {
      await mongoose.disconnect();
      console.log('[DNBS API] Shutdown complete.');
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer();
