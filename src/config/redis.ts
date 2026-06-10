import { Redis, type RedisOptions } from 'ioredis';
import { env } from './env';
import { logger } from './logger';

let platformRedis: Redis | null = null;

export function getPlatformRedis(): Redis {
  if (platformRedis) return platformRedis;

  const url = env.REDIS_URL;
  if (!url) {
    throw new Error('REDIS_URL is not set — platform Redis unavailable');
  }

  platformRedis = new Redis(url, { maxRetriesPerRequest: 3 });

  platformRedis.on('connect', () => logger.info('Platform Redis connected'));
  platformRedis.on('error', (err: Error) => logger.error({ err }, 'Platform Redis error'));

  return platformRedis;
}

/** Create an ad-hoc Redis client from a user-supplied URL (for their own instance). */
export async function createUserRedisClient(url: string): Promise<Redis> {
  const client = new Redis(url, { maxRetriesPerRequest: 3, connectTimeout: 5000 });
  await new Promise<void>((resolve, reject) => {
    client.once('ready', resolve);
    client.once('error', reject);
  });
  return client;
}

/**
 * Returns plain ioredis options for BullMQ workers/queues.
 * Avoids passing a Redis instance across different ioredis versions.
 */
export function getBullMQConnection(): RedisOptions {
  const raw = env.REDIS_URL;
  try {
    const u = new URL(raw ?? 'redis://127.0.0.1:6379');
    return {
      host: u.hostname,
      port: u.port ? parseInt(u.port, 10) : 6379,
      password: u.password || undefined,
      db: u.pathname && u.pathname !== '/' ? parseInt(u.pathname.slice(1), 10) : 0,
      maxRetriesPerRequest: null,
    };
  } catch {
    return { host: '127.0.0.1', port: 6379, maxRetriesPerRequest: null };
  }
}

/** Test a user-supplied Redis URL. Returns true on success. */
export async function testRedisConnection(url: string): Promise<boolean> {
  let client: Redis | null = null;
  try {
    client = await createUserRedisClient(url);
    await client.ping();
    return true;
  } catch {
    return false;
  } finally {
    if (client) await client.quit().catch(() => {});
  }
}
