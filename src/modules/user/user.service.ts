import { User } from '../auth/auth.model';
import { UserProfile } from './user.model';
import { AppError } from '../../middleware/error.middleware';

export async function getProfile(userId: string) {
  const user = await User.findById(userId).populate('workspaceId');
  if (!user) throw new AppError(404, 'User not found');

  const profile = await UserProfile.findOne({ userId });

  return {
    id: user._id,
    email: user.email,
    planTier: user.planTier,
    workspaceId: user.workspaceId,
    redditConnected: user.redditConnected,
    onboardingCompleted: profile?.onboardingCompleted ?? false,
    timezone: profile?.timezone ?? 'Asia/Kolkata',
    lastActiveAt: user.lastActiveAt,
    createdAt: (user as any).createdAt,
  };
}

export async function updateTimezone(userId: string, workspaceId: string, timezone: string) {
  const profile = await UserProfile.findOneAndUpdate(
    { userId },
    { $setOnInsert: { workspaceId }, $set: { timezone } },
    { upsert: true, new: true },
  );
  return { timezone: profile.timezone };
}
