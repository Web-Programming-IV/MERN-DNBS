import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { createCorsOptions } from './config/cors.js';
import { getHealth, getReadiness, retryDatabase } from './controllers/healthController.js';
import authRoutes from './routes/authRoutes.js';
import noticeRoutes from './routes/noticeRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware.js';

const app = express();

if (env.trustProxy) {
  app.set('trust proxy', 1);
}

app.use(helmet());
app.use(cors(createCorsOptions()));
app.use(express.json({ limit: '100kb' }));
app.use(morgan(env.isProduction ? 'combined' : 'dev'));

// Health & DB check endpoints
app.get('/api/health', getHealth);
app.get('/api/health/ready', getReadiness);
app.post('/api/health/db/retry', retryDatabase);

// DNBS API routes
app.use('/api/auth', authRoutes);
app.use('/api/notices', noticeRoutes);
app.use('/api/analytics', analyticsRoutes);

app.get('/', (_req, res) => {
  res.json({
    name: 'Digital Notice Board System (DNBS) API',
    version: '2.0.0',
    environment: env.nodeEnv,
    health: '/api/health',
    readiness: '/api/health/ready',
    publicNotices: '/api/notices/public',
  });
});

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
