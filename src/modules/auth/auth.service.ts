import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env';
import { User, Workspace, RefreshToken } from './auth.model';
import { AuthPayload } from '../../types';
import { AppError } from '../../middleware/error.middleware';
import type { RegisterInput, LoginInput } from './auth.validation';

const SALT_ROUNDS = 12;

interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

function signAccess(payload: AuthPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN as any });
}

function signRefresh(userId: string): string {
  return jwt.sign({ userId }, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN as any,
  });
}

export async function register(input: RegisterInput): Promise<{ user: object; tokens: TokenPair }> {
  const existing = await User.findOne({ email: input.email });
  if (existing) throw new AppError(409, 'Email already registered');

  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);

  // Create workspace first
  const workspace = await Workspace.create({
    name: input.workspaceName,
    planTier: 'starter',
    whiteLabelSettings: {},
    // ownerUserId set after user creation
    ownerUserId: new (await import('mongoose')).default.Types.ObjectId(),
  });

  const user = await User.create({
    email: input.email,
    passwordHash,
    planTier: 'starter',
    workspaceId: workspace._id,
  });

  // Back-fill ownerUserId
  workspace.ownerUserId = user._id as any;
  await workspace.save();

  const payload: AuthPayload = {
    userId: (user._id as any).toString(),
    email: user.email,
    workspaceId: (workspace._id as any).toString(),
    planTier: user.planTier,
    redditConnected: user.redditConnected,
  };

  const tokens = await issueTokenPair(payload);

  return {
    user: {
      id: user._id,
      email: user.email,
      planTier: user.planTier,
      workspaceId: workspace._id,
      redditConnected: user.redditConnected,
    },
    tokens,
  };
}

export async function login(input: LoginInput): Promise<{ user: object; tokens: TokenPair }> {
  const user = await User.findOne({ email: input.email }).select('+passwordHash');
  if (!user) throw new AppError(401, 'Invalid email or password');

  const valid = await bcrypt.compare(input.password, user.passwordHash);
  if (!valid) throw new AppError(401, 'Invalid email or password');

  user.lastActiveAt = new Date();
  await user.save();

  const payload: AuthPayload = {
    userId: (user._id as any).toString(),
    email: user.email,
    workspaceId: user.workspaceId.toString(),
    planTier: user.planTier,
    redditConnected: user.redditConnected,
  };

  const tokens = await issueTokenPair(payload);

  return {
    user: {
      id: user._id,
      email: user.email,
      planTier: user.planTier,
      workspaceId: user.workspaceId,
      redditConnected: user.redditConnected,
    },
    tokens,
  };
}

export async function refresh(token: string): Promise<TokenPair> {
  const stored = await RefreshToken.findOne({ token });
  if (!stored) throw new AppError(401, 'Invalid refresh token');
  if (stored.expiresAt < new Date()) {
    await stored.deleteOne();
    throw new AppError(401, 'Refresh token expired');
  }

  let payload: { userId: string };
  try {
    payload = jwt.verify(token, env.JWT_REFRESH_SECRET) as { userId: string };
  } catch {
    throw new AppError(401, 'Invalid refresh token');
  }

  const user = await User.findById(payload.userId);
  if (!user) throw new AppError(401, 'User not found');

  await stored.deleteOne();

  const authPayload: AuthPayload = {
    userId: (user._id as any).toString(),
    email: user.email,
    workspaceId: user.workspaceId.toString(),
    planTier: user.planTier,
    redditConnected: user.redditConnected,
  };

  return issueTokenPair(authPayload);
}

export async function logout(refreshToken: string): Promise<void> {
  await RefreshToken.deleteOne({ token: refreshToken });
}

export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) throw new AppError(404, 'User not found');

  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) throw new AppError(401, 'Current password is incorrect');

  user.passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  await user.save();

  // Invalidate all refresh tokens for this user
  await RefreshToken.deleteMany({ userId });
}

async function issueTokenPair(payload: AuthPayload): Promise<TokenPair> {
  const accessToken = signAccess(payload);
  const rawRefresh = signRefresh(payload.userId);

  const expiresIn = parseDuration(env.JWT_REFRESH_EXPIRES_IN);
  await RefreshToken.create({
    userId: payload.userId,
    token: rawRefresh,
    expiresAt: new Date(Date.now() + expiresIn),
  });

  return { accessToken, refreshToken: rawRefresh };
}

function parseDuration(dur: string): number {
  const match = dur.match(/^(\d+)([smhd])$/);
  if (!match) return 30 * 24 * 3600 * 1000;
  const [, num, unit] = match;
  const n = parseInt(num, 10);
  const map: Record<string, number> = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 };
  return n * (map[unit] ?? 86_400_000);
}
