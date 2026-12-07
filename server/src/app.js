import fs from 'node:fs';
import path from 'node:path';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import routes from './routes/index.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { ApiError } from './utils/ApiError.js';

export const app = express();

app.set('trust proxy', 1);

app.use(
  helmet({
    // The marketing site loads fonts and demo photography from remote CDNs.
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(cors({ origin: env.clientOrigin, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());
if (!env.isProd) app.use(morgan('dev'));

app.use('/uploads', express.static(env.uploadDir, { maxAge: '7d' }));
app.use('/api', routes);
app.use('/api', (req, res, next) => next(new ApiError(404, 'API route not found.')));

// Serve the production client build when available (npm run build && npm start).
if (fs.existsSync(env.clientDist)) {
  app.use(express.static(env.clientDist));
  app.get('*', (req, res) => {
    res.sendFile(path.join(env.clientDist, 'index.html'));
  });
}

app.use(notFound);
app.use(errorHandler);
