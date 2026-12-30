import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { getHealth, retryDatabase } from './controllers/healthController.js';
import authRoutes from './routes/authRoutes.js';
import noticeRoutes from './routes/noticeRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware.js';

const app = express();

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || env.clientOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '100kb' }));
if (!env.isProduction) {
  app.use(morgan('dev'));
}

// Health & DB check
app.get('/api/health', getHealth);
app.post('/api/health/db/retry', retryDatabase);

// DNBS API routes
app.use('/api/auth', authRoutes);
app.use('/api/notices', noticeRoutes);

app.get('/', (_req, res) => {
  res.json({
    name: 'Digital Notice Board System (DNBS) API',
    version: '2.0.0',
    health: '/api/health',
    publicNotices: '/api/notices/public',
  });
});

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
