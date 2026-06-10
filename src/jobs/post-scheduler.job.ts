import { Worker, Job } from 'bullmq';
import { getBullMQConnection } from '../config/redis';
import { ContentPiece } from '../modules/content/content.model';
import { Campaign } from '../modules/campaign/campaign.model';
import { getSnoowrapClient } from '../modules/reddit/reddit-account.service';
import logger from '../config/logger';
import { PostSchedulerJobData } from '../queues';

async function processScheduledPost(job: Job<PostSchedulerJobData>) {
  const { workspaceId, campaignId, contentPieceId, accountId } = job.data;

  const [piece, campaign] = await Promise.all([
    ContentPiece.findOne({ _id: contentPieceId, workspaceId }),
    Campaign.findOne({ _id: campaignId, workspaceId }),
  ]);

  if (!piece || !campaign) {
    logger.warn({ contentPieceId, campaignId }, 'Post job skipped — content or campaign not found');
    return;
  }

  if (piece.status !== 'approved' && piece.status !== 'scheduled') {
    logger.warn({ contentPieceId, status: piece.status }, 'Post job skipped — content not approved');
    return;
  }

  try {
    const r = await getSnoowrapClient(accountId);
    const subreddit = piece.subreddit;

    // Cast to any to work around snoowrap's recursive type definitions
    const submission: { id: string; permalink: string } = await (r as any)
      .getSubreddit(subreddit)
      .submitSelfpost({
        subredditName: subreddit,
        title: piece.title,
        text: piece.body,
        flairText: piece.flair,
      });

    piece.status = 'posted';
    piece.postedAt = new Date();
    piece.redditPostId = submission.id;
    piece.redditPostUrl = `https://reddit.com${submission.permalink}`;
    await piece.save();

    await Campaign.findByIdAndUpdate(campaignId, {
      $inc: { 'stats.postedCount': 1 },
    });

    logger.info({ contentPieceId, redditPostId: submission.id }, 'Post published to Reddit');
  } catch (err: any) {
    piece.status = 'failed';
    await piece.save();

    await Campaign.findByIdAndUpdate(campaignId, {
      $inc: { 'stats.failedCount': 1 },
    });

    logger.error({ contentPieceId, err: err?.message }, 'Post scheduling failed');
    throw err;
  }
}

export function startPostSchedulerWorker() {
  const worker = new Worker<PostSchedulerJobData>('post-scheduler', processScheduledPost, {
    connection: getBullMQConnection(),
    concurrency: 2,
  });

  worker.on('failed', (job, err) => {
    logger.error({ jobId: job?.id, err: err.message }, 'Post scheduler job failed');
  });

  return worker;
}
