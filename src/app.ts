import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import pinoHttp from 'pino-http';
import logger from './config/logger';
import { env } from './config/env';
import { errorHandler, notFound } from './middleware/error.middleware';

import authRoutes from './modules/auth/auth.routes';
import userRoutes from './modules/user/user.routes';
import redditRoutes from './modules/reddit/reddit-account.routes';
import subredditRoutes from './modules/subreddit/subreddit.routes';
import warmupRoutes from './modules/warmup/warmup.routes';
import safetyRoutes from './modules/safety/safety.routes';
import contentRoutes from './modules/content/content.routes';
import campaignRoutes from './modules/campaign/campaign.routes';

const app = express();

app.use(helmet());
app.use(cors({ origin: env.CLIENT_ORIGIN, credentials: true }));
app.use(compression() as any);
app.use(cookieParser());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(pinoHttp({ logger }));

app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/user', userRoutes);
app.use('/api/reddit', redditRoutes);
app.use('/api/subreddits', subredditRoutes);
app.use('/api/warmup', warmupRoutes);
app.use('/api/safety', safetyRoutes);
app.use('/api/content', contentRoutes);
app.use('/api/campaigns', campaignRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
