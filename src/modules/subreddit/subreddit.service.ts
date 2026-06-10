import Snoowrap from 'snoowrap';
import { env } from '../../config/env';
import { SubredditProfile } from './subreddit.model';
import { AppError } from '../../middleware/error.middleware';

const USER_AGENT = 'RedditReach/1.0 (by /u/redditreach_app)';

function getReadonlyClient() {
  return new Snoowrap({
    userAgent: USER_AGENT,
    clientId: env.REDDIT_CLIENT_ID,
    clientSecret: env.REDDIT_CLIENT_SECRET,
    username: '',
    password: '',
  });
}

function calcPVS(sub: any): number {
  let score = 50;
  if (sub.subscribers > 100_000) score += 10;
  if (sub.subscribers > 500_000) score += 5;
  if (sub.active_user_count > 500) score += 10;
  if (sub.over18) score -= 25;
  if (sub.subreddit_type === 'private') score -= 30;
  if (sub.submission_type === 'link') score -= 5;
  return Math.max(0, Math.min(100, score));
}

export async function analyzeSubreddit(workspaceId: string, subredditName: string) {
  const r = getReadonlyClient();
  let sub: any;
  try {
    sub = await (r as any).getSubreddit(subredditName).fetch();
  } catch {
    throw new AppError(404, `Subreddit r/${subredditName} not found or inaccessible`);
  }

  const pvs = calcPVS(sub);

  const rules: any[] = await (sub as any).getRules().catch(() => []);
  const rulesSummary = rules
    .slice(0, 5)
    .map((rule: any) => rule.short_name ?? rule.description ?? '')
    .filter(Boolean)
    .join('; ');

  const mods: any[] = await sub.getModerators().catch(() => []);

  const trendEntry = {
    recordedAt: new Date(),
    subscriberCount: sub.subscribers ?? 0,
    activeUsers: sub.active_user_count ?? 0,
  };

  const profile = await SubredditProfile.findOneAndUpdate(
    { workspaceId, subredditName: subredditName.toLowerCase() },
    {
      displayName: sub.display_name,
      description: sub.public_description?.slice(0, 500) ?? '',
      subscriberCount: sub.subscribers ?? 0,
      activeUsersNow: sub.active_user_count ?? 0,
      promotionViabilityScore: pvs,
      rulesSummary,
      postingRestrictions: {
        requiresFlair: Boolean(sub.link_flair_enabled),
        linkPostsAllowed: sub.submission_type !== 'self',
        imagePostsAllowed: true,
        minAccountAgeDays: 0,
        minKarma: 0,
        noPromotionAllowed: rulesSummary.toLowerCase().includes('no promotion') ||
          rulesSummary.toLowerCase().includes('no self-promotion'),
      },
      moderatorCount: mods.length,
      isNSFW: Boolean(sub.over18),
      isPrivate: sub.subreddit_type === 'private',
      lastAnalyzed: new Date(),
      $push: { trendData: { $each: [trendEntry], $slice: -30 } },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );

  return profile;
}

export async function getProfiles(workspaceId: string, page = 1, limit = 20) {
  const skip = (page - 1) * limit;
  const [profiles, total] = await Promise.all([
    SubredditProfile.find({ workspaceId })
      .sort({ promotionViabilityScore: -1 })
      .skip(skip)
      .limit(limit),
    SubredditProfile.countDocuments({ workspaceId }),
  ]);
  return { profiles, total, page, limit };
}

export async function getProfile(workspaceId: string, subredditName: string) {
  const profile = await SubredditProfile.findOne({
    workspaceId,
    subredditName: subredditName.toLowerCase(),
  });
  if (!profile) throw new AppError(404, `No analysis found for r/${subredditName}`);
  return profile;
}

export async function deleteProfile(workspaceId: string, subredditName: string) {
  const result = await SubredditProfile.deleteOne({
    workspaceId,
    subredditName: subredditName.toLowerCase(),
  });
  if (result.deletedCount === 0) throw new AppError(404, `No analysis found for r/${subredditName}`);
}
