import { Worker, Job } from 'bullmq';
import { getBullMQConnection } from '../config/redis';
import { WarmupTask } from '../modules/warmup/warmup.model';
import { getSnoowrapClient } from '../modules/reddit/reddit-account.service';
import logger from '../config/logger';
import { WarmupJobData } from '../queues';

async function processWarmupTask(job: Job<WarmupJobData>) {
  const { workspaceId, accountId, taskId } = job.data;

  const task = await WarmupTask.findOne({ _id: taskId, workspaceId });
  if (!task || task.status !== 'pending') return;

  try {
    const r = await getSnoowrapClient(accountId);

    await new Promise((resolve) => setTimeout(resolve, task.humanDelayMs));

    // Cast snoowrap calls to any to work around its recursive type definitions
    const rr = r as any;

    switch (task.taskType) {
      case 'browse':
        await rr.getHot(task.subreddit, { limit: 5 });
        break;

      case 'upvote': {
        if (!task.targetUrl) break;
        const postId = task.targetUrl.split('/comments/')[1]?.split('/')[0];
        if (postId) await rr.getSubmission(postId).upvote();
        break;
      }

      case 'subscribe':
        await rr.getSubreddit(task.subreddit).subscribe();
        break;

      case 'comment': {
        if (!task.targetUrl || !task.content) break;
        const postId = task.targetUrl.split('/comments/')[1]?.split('/')[0];
        if (postId) await rr.getSubmission(postId).reply(task.content);
        break;
      }

      case 'post': {
        if (!task.content) break;
        const [title, ...bodyLines] = task.content.split('\n');
        await rr.getSubreddit(task.subreddit).submitSelfpost({
          subredditName: task.subreddit,
          title: title ?? 'Post',
          text: bodyLines.join('\n'),
        });
        break;
      }
    }

    task.status = 'completed';
    task.completedAt = new Date();
    await task.save();

    logger.info({ taskId, taskType: task.taskType }, 'Warmup task completed');
  } catch (err: any) {
    task.status = 'failed';
    task.failReason = err?.message ?? 'Unknown error';
    await task.save();

    logger.error({ taskId, err: err?.message }, 'Warmup task failed');
    throw err;
  }
}

export function startWarmupWorker() {
  const worker = new Worker<WarmupJobData>('warmup', processWarmupTask, {
    connection: getBullMQConnection(),
    concurrency: 3,
  });

  worker.on('failed', (job, err) => {
    logger.error({ jobId: job?.id, err: err.message }, 'Warmup job failed');
  });

  return worker;
}
