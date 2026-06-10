import { SafetyProfile, AccountHealthLog } from './safety.model';
import { RedditAccount } from '../reddit/reddit-account.model';
import { AppError } from '../../middleware/error.middleware';
import { encrypt, decrypt } from '../../utils';

export async function getOrCreateProfile(workspaceId: string, accountId: string) {
  const account = await RedditAccount.findOne({ _id: accountId, workspaceId });
  if (!account) throw new AppError(404, 'Reddit account not found');

  const profile = await SafetyProfile.findOneAndUpdate(
    { workspaceId, accountId },
    { $setOnInsert: { workspaceId, accountId } },
    { upsert: true, new: true },
  );

  return profile;
}

export async function updateProfile(
  workspaceId: string,
  accountId: string,
  updates: Partial<{
    dailyPostLimit: number;
    dailyCommentLimit: number;
    minDelayBetweenActionsMs: number;
    maxDelayBetweenActionsMs: number;
    activeHoursStart: number;
    activeHoursEnd: number;
    timezone: string;
    proxyUrl: string;
    rotateUserAgent: boolean;
    sessionConfig: { maxSessionDurationMin: number; breakBetweenSessionsMin: number };
  }>,
) {
  const patch: any = { ...updates };

  if (updates.proxyUrl !== undefined) {
    patch.proxyUrl = updates.proxyUrl ? encrypt(updates.proxyUrl) : undefined;
  }

  const profile = await SafetyProfile.findOneAndUpdate(
    { workspaceId, accountId },
    { $set: patch },
    { new: true },
  );

  if (!profile) throw new AppError(404, 'Safety profile not found');
  return profile;
}

export async function logHealthCheck(
  workspaceId: string,
  accountId: string,
  data: {
    shadowBanned: boolean;
    suspended: boolean;
    karmaPost: number;
    karmaComment: number;
    healthScore: number;
    suspensionRiskScore: number;
    flags: string[];
  },
) {
  const log = await AccountHealthLog.create({
    workspaceId,
    accountId,
    checkedAt: new Date(),
    ...data,
  });

  await RedditAccount.findByIdAndUpdate(accountId, {
    shadowBanned: data.shadowBanned,
    healthScore: data.healthScore,
    suspensionRiskScore: data.suspensionRiskScore,
    karmaPost: data.karmaPost,
    karmaComment: data.karmaComment,
    lastHealthCheck: new Date(),
  });

  await SafetyProfile.findOneAndUpdate(
    { accountId },
    { $set: { lastSafetyCheck: new Date(), riskFlags: data.flags } },
  );

  return log;
}

export async function getHealthHistory(workspaceId: string, accountId: string, limit = 30) {
  return AccountHealthLog.find({ workspaceId, accountId })
    .sort({ checkedAt: -1 })
    .limit(limit);
}

export async function getDecryptedProxyUrl(accountId: string): Promise<string | null> {
  const profile = await SafetyProfile.findOne({ accountId }).select('+proxyUrl');
  if (!profile?.proxyUrl) return null;
  return decrypt(profile.proxyUrl);
}
