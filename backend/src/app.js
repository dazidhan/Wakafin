import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { createApiRouter } from './routes/index.js';
import { notFoundHandler, errorHandler } from './middlewares/errorHandler.js';

function parseAllowedOrigins(raw) {
  return new Set(
    String(raw || '')
      .split(',')
      .map((origin) => origin.trim().replace(/\/+$/, ''))
      .filter(Boolean)
  );
}

export function createApp(deps = {}) {
  const app = express();
  const allowedOrigins = parseAllowedOrigins(env.FRONTEND_URL);

  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        const normalized = origin.trim().replace(/\/+$/, '');
        return callback(null, allowedOrigins.has(normalized));
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.get('/', (_req, res) => {
    res.json({
      success: true,
      data: {
        service: 'wakafin-api',
        status: 'ok',
        health: '/api/health',
      },
    });
  });

  app.use('/api', createApiRouter(deps));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
