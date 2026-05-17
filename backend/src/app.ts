/**
 * Express Application Setup
 */

import express, {
  Express,
  Request,
  Response,
  NextFunction,
  Router,
} from 'express';
import path from 'path';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import cors from 'cors';
import { logger } from '@/utils/logger';
import { getEnv } from '@/config/env';
import { corsOriginCallback } from '@/config/cors';
import { errorHandler } from '@/middleware/errorHandler';
import mediaRoutes from '@/routes/mediaRoutes';
import downloadRoutes from '@/routes/downloadRoutes';
import healthRoutes from '@/routes/healthRoutes';
import adminRoutes from '@/routes/adminRoutes';
import fileRoutes from '@/routes/fileRoutes';
import webRoutes from '@/routes/webRoutes';
import appRoutes from '@/routes/appRoutes';

export function createApp(): Express {
  const app = express();

  // Trust proxy
  app.set('trust proxy', 1);

  // Security middleware
  app.use(helmet());
  app.use(compression());

  // CORS
  app.use(
    cors({
      origin: corsOriginCallback,
      credentials: true,
    })
  );

  // Body parsing
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ limit: '10mb', extended: true }));

  app.use(
    '/uploads/notifications',
    express.static(path.join(getEnv().uploadsDir, 'notifications'), {
      maxAge: '7d',
      immutable: true,
      setHeaders: (res) => {
        res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
        res.setHeader('Cache-Control', 'public, max-age=604800, immutable');
      },
    })
  );

  // Rate limiting
  const env = getEnv();
  const limiter = rateLimit({
    windowMs: env.rateLimitWindowMs,
    max: env.rateLimitMaxRequests,
    message: 'Too many requests from this IP, please try again later.',
    standardHeaders: true,
    legacyHeaders: false,
  });

  app.use('/api/', limiter);

  // Request logging
  app.use((req: Request, res: Response, next: NextFunction) => {
    const startTime = Date.now();

    res.on('finish', () => {
      const duration = Date.now() - startTime;
      logger.info(`${req.method} ${req.path} - ${res.statusCode} - ${duration}ms`);
    });

    next();
  });

  // Routes
  app.use('/', webRoutes);
  app.use('/api/app', appRoutes);
  app.use('/api/media', mediaRoutes);
  app.use('/api/downloads', downloadRoutes);
  app.use('/api/files', fileRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api', healthRoutes);

  // Health check (no auth required)
  app.get('/health', (req: Request, res: Response) => {
    res.json({ status: 'ok' });
  });

  // 404 handler
  app.use((req: Request, res: Response) => {
    res.status(404).json({ error: 'Not Found' });
  });

  // Error handler
  app.use(errorHandler);

  logger.info('Express app created');
  return app;
}

export default createApp;
