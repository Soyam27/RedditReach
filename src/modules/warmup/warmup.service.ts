import { WarmupTask } from './warmup.model';
import { RedditAccount } from '../reddit/reddit-account.model';
import { AppError } from '../../middleware/error.middleware';
import { WarmupPhase } from '../../types';

const PHASE_LABELS: Record<WarmupPhase, string> = {
  1: 'Ghost Mode',
  2: 'Commenter',
  3: 'Value Poster',
  4: 'Soft Linker',
  5: 'Campaign Ready',
};

const PHASE_DURATION_DAYS: Record<WarmupPhase, number> = {
  1: 3,
  2: 7,
  3: 10,
  4: 7,
  5: 0,
};

export async function getAccountTasks(
  workspaceId: string,
  accountId: string,
  status?: string,
  page = 1,
  limit = 20,
) {
  const filter: any = { workspaceId, accountId };
  if (status) filter.status = status;

  const skip = (page - 1) * limit;
  const [tasks, total] = await Promise.all([
    WarmupTask.find(filter).sort({ scheduledFor: 1 }).skip(skip).limit(limit),
    WarmupTask.countDocuments(filter),
  ]);

  return { tasks, total, page, limit };
}

export async function markTaskComplete(taskId: string, workspaceId: string) {
  const task = await WarmupTask.findOne({ _id: taskId, workspaceId });
  if (!task) throw new AppError(404, 'Warmup task not found');
  if (task.status !== 'pending') throw new AppError(400, 'Task is not in pending state');

  task.status = 'completed';
  task.completedAt = new Date();
  await task.save();
  return task;
}

export async function markTaskFailed(taskId: string, workspaceId: string, reason: string) {
  const task = await WarmupTask.findOne({ _id: taskId, workspaceId });
  if (!task) throw new AppError(404, 'Warmup task not found');

  task.status = 'failed';
  task.failReason = reason;
  await task.save();
  return task;
}

export async function skipTask(taskId: string, workspaceId: string) {
  const task = await WarmupTask.findOne({ _id: taskId, workspaceId });
  if (!task) throw new AppError(404, 'Warmup task not found');

  task.status = 'skipped';
  await task.save();
  return task;
}

export async function getWarmupStatus(workspaceId: string, accountId: string) {
  const account = await RedditAccount.findOne({ _id: accountId, workspaceId });
  if (!account) throw new AppError(404, 'Reddit account not found');

  const [pending, completed, failed] = await Promise.all([
    WarmupTask.countDocuments({ accountId, status: 'pending' }),
    WarmupTask.countDocuments({ accountId, status: 'completed' }),
    WarmupTask.countDocuments({ accountId, status: 'failed' }),
  ]);

  const phase = account.warmupPhase as WarmupPhase;
  const daysInPhase = Math.floor(
    (Date.now() - account.warmupPhaseStartDate.getTime()) / 86_400_000,
  );
  const daysRequired = PHASE_DURATION_DAYS[phase];
  const canAdvance = phase < 5 && daysInPhase >= daysRequired && pending === 0;

  return {
    accountId: account._id,
    redditUsername: account.redditUsername,
    currentPhase: phase,
    phaseLabel: PHASE_LABELS[phase],
    daysInPhase,
    daysRequired,
    canAdvance,
    taskStats: { pending, completed, failed },
    healthScore: account.healthScore,
    suspensionRiskScore: account.suspensionRiskScore,
  };
}

export async function advancePhase(workspaceId: string, accountId: string) {
  const account = await RedditAccount.findOne({ _id: accountId, workspaceId });
  if (!account) throw new AppError(404, 'Reddit account not found');

  if (account.warmupPhase >= 5) throw new AppError(400, 'Account is already Campaign Ready');

  const pending = await WarmupTask.countDocuments({ accountId, status: 'pending' });
  if (pending > 0) throw new AppError(400, 'Complete all pending tasks before advancing phase');

  const nextPhase = (account.warmupPhase + 1) as WarmupPhase;
  account.warmupPhase = nextPhase;
  account.warmupPhaseStartDate = new Date();
  await account.save();

  return {
    newPhase: nextPhase,
    phaseLabel: PHASE_LABELS[nextPhase],
  };
}
