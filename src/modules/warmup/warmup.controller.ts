import { Response, NextFunction } from 'express';
import * as WarmupService from './warmup.service';
import { AuthRequest } from '../../types';
import { ok, paginationDefaults } from '../../utils';

export async function getStatus(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const status = await WarmupService.getWarmupStatus(
      req.user!.workspaceId,
      req.params.accountId,
    );
    res.status(200).json(ok(status));
  } catch (err) {
    next(err);
  }
}

export async function getTasks(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { page, limit } = paginationDefaults(req.query);
    const result = await WarmupService.getAccountTasks(
      req.user!.workspaceId,
      req.params.accountId,
      req.query.status as string | undefined,
      page,
      limit,
    );
    res.status(200).json(ok(result));
  } catch (err) {
    next(err);
  }
}

export async function completeTask(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const task = await WarmupService.markTaskComplete(req.params.taskId, req.user!.workspaceId);
    res.status(200).json(ok(task, 'Task marked complete'));
  } catch (err) {
    next(err);
  }
}

export async function failTask(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const task = await WarmupService.markTaskFailed(
      req.params.taskId,
      req.user!.workspaceId,
      req.body.reason ?? 'Unknown error',
    );
    res.status(200).json(ok(task, 'Task marked failed'));
  } catch (err) {
    next(err);
  }
}

export async function skipTask(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const task = await WarmupService.skipTask(req.params.taskId, req.user!.workspaceId);
    res.status(200).json(ok(task, 'Task skipped'));
  } catch (err) {
    next(err);
  }
}

export async function advancePhase(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await WarmupService.advancePhase(
      req.user!.workspaceId,
      req.params.accountId,
    );
    res.status(200).json(ok(result, `Advanced to Phase ${result.newPhase}: ${result.phaseLabel}`));
  } catch (err) {
    next(err);
  }
}
