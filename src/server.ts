import { connectDB } from './config/db';
import { env } from './config/env';
import logger from './config/logger';
import app from './app';
import { startWarmupWorker } from './jobs/warmup-task.job';
import { startPostSchedulerWorker } from './jobs/post-scheduler.job';

async function bootstrap() {
  await connectDB();

  const warmupWorker = startWarmupWorker();
  const postWorker = startPostSchedulerWorker();

  const server = app.listen(env.PORT, () => {
    logger.info({ port: env.PORT, env: env.NODE_ENV }, 'Server started');
  });

  async function shutdown(signal: string) {
    logger.info({ signal }, 'Graceful shutdown initiated');
    server.close(async () => {
      await warmupWorker.close();
      await postWorker.close();
      process.exit(0);
    });
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

bootstrap().catch((err) => {
  logger.error({ err }, 'Failed to start server');
  process.exit(1);
});
