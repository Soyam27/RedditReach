import { Response, NextFunction } from 'express';
import * as SafetyService from './safety.service';
import { AuthRequest } from '../../types';
import { ok } from '../../utils';

export async function getProfile(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const profile = await SafetyService.getOrCreateProfile(
      req.user!.workspaceId,
      req.params.accountId,
    );
    res.status(200).json(ok(profile));
  } catch (err) {
    next(err);
  }
}

export async function updateProfile(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const profile = await SafetyService.updateProfile(
      req.user!.workspaceId,
      req.params.accountId,
      req.body,
    );
    res.status(200).json(ok(profile, 'Safety profile updated'));
  } catch (err) {
    next(err);
  }
}

export async function getHealthHistory(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const limit = Number(req.query.limit) || 30;
    const logs = await SafetyService.getHealthHistory(
      req.user!.workspaceId,
      req.params.accountId,
      limit,
    );
    res.status(200).json(ok(logs));
  } catch (err) {
    next(err);
  }
}
