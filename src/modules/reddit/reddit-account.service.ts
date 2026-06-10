import Snoowrap from 'snoowrap';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env';
import { RedditAccount } from './reddit-account.model';
import { User } from '../auth/auth.model';
import { encrypt, decrypt } from '../../utils';
import { AppError } from '../../middleware/error.middleware';

const USER_AGENT = 'RedditReach/1.0 (by /u/redditreach_app)';
const OAUTH_SCOPES = ['identity', 'read', 'submit', 'subscribe', 'history', 'mysubreddits', 'account'];

export function getOAuthUrl(userId: string, workspaceId: string): string {
  const state = jwt.sign({ userId, workspaceId }, env.JWT_SECRET, { expiresIn: '10m' });

  return (Snoowrap as any).getAuthUrl({
    clientId: env.REDDIT_CLIENT_ID,
    scope: OAUTH_SCOPES,
    redirectUri: env.REDDIT_REDIRECT_URI,
    permanent: true,
    state,
  });
}

export async function handleOAuthCallback(code: string, state: string) {
  let userId: string;
  let workspaceId: string;
  try {
    const decoded = jwt.verify(state, env.JWT_SECRET) as { userId: string; workspaceId: string };
    userId = decoded.userId;
    workspaceId = decoded.workspaceId;
  } catch {
    throw new AppError(400, 'Invalid or expired OAuth state — please try connecting again');
  }

  let r: Snoowrap;
  try {
    r = await (Snoowrap as any).fromAuthCode({
      code,
      userAgent: USER_AGENT,
      clientId: env.REDDIT_CLIENT_ID,
      clientSecret: env.REDDIT_CLIENT_SECRET,
      redirectUri: env.REDDIT_REDIRECT_URI,
    });
  } catch {
    throw new AppError(400, 'Failed to exchange Reddit authorization code — please try again');
  }

  const me: any = await (r as any).getMe().fetch();
  const redditUsername = me.name;

  const existing = await RedditAccount.findOne({ workspaceId, redditUsername });
  if (existing && existing.isActive) {
    throw new AppError(409, `Reddit account u/${redditUsername} is already connected`);
  }

  const accessToken = encrypt((r as any).accessToken ?? '');
  const refreshToken = encrypt((r as any).refreshToken ?? '');
  const tokenExpiresAt = new Date(Date.now() + ((r as any).tokenExpiration ?? 3600) * 1000);

  const createdAt = new Date(me.created_utc * 1000);
  const accountAgeDays = Math.floor((Date.now() - createdAt.getTime()) / 86_400_000);

  if (existing) {
    existing.accessToken = accessToken;
    existing.refreshToken = refreshToken;
    existing.tokenExpiresAt = tokenExpiresAt;
    existing.karmaPost = me.link_karma;
    existing.karmaComment = me.comment_karma;
    existing.accountAgeDays = accountAgeDays;
    existing.isActive = true;
    await existing.save();
  } else {
    await RedditAccount.create({
      workspaceId,
      userId,
      redditUsername,
      accessToken,
      refreshToken,
      tokenExpiresAt,
      scopes: OAUTH_SCOPES,
      karmaPost: me.link_karma,
      karmaComment: me.comment_karma,
      accountAgeDays,
    });
  }

  await User.findByIdAndUpdate(userId, { redditConnected: true });

  return { redditUsername, karmaPost: me.link_karma, karmaComment: me.comment_karma };
}

export async function getAccounts(workspaceId: string) {
  return RedditAccount.find({ workspaceId, isActive: true }).select(
    '-accessToken -refreshToken',
  );
}

export async function disconnectAccount(accountId: string, workspaceId: string) {
  const account = await RedditAccount.findOne({ _id: accountId, workspaceId });
  if (!account) throw new AppError(404, 'Reddit account not found');

  account.isActive = false;
  await account.save();

  const remaining = await RedditAccount.countDocuments({ workspaceId, isActive: true });
  if (remaining === 0) {
    const anyUser = await User.findOne({ workspaceId });
    if (anyUser) {
      await User.updateMany({ workspaceId }, { redditConnected: false });
    }
  }
}

export async function getSnoowrapClient(accountId: string): Promise<Snoowrap> {
  const account = await RedditAccount.findById(accountId).select('+accessToken +refreshToken');
  if (!account) throw new AppError(404, 'Reddit account not found');

  const accessToken = decrypt(account.accessToken);
  const refreshToken = decrypt(account.refreshToken);

  return new Snoowrap({
    userAgent: USER_AGENT,
    clientId: env.REDDIT_CLIENT_ID,
    clientSecret: env.REDDIT_CLIENT_SECRET,
    accessToken,
    refreshToken,
  });
}
