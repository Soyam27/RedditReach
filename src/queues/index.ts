import { Queue } from 'bullmq';
import { getBullMQConnection } from '../config/redis';

const connection = getBullMQConnection();

export const warmupQueue = new Queue('warmup', { connection });
export const postSchedulerQueue = new Queue('post-scheduler', { connection });

export type WarmupJobData = {
  workspaceId: string;
  accountId: string;
  taskId: string;
};

export type PostSchedulerJobData = {
  workspaceId: string;
  campaignId: string;
  contentPieceId: string;
  accountId: string;
};
