import { Response, NextFunction } from 'express';
import * as UserService from './user.service';
import { AuthRequest } from '../../types';
import { ok } from '../../utils';

export async function getProfile(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const profile = await UserService.getProfile(req.user!.userId);
    res.status(200).json(ok(profile));
  } catch (err) {
    next(err);
  }
}

export async function updateTimezone(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await UserService.updateTimezone(
      req.user!.userId,
      req.user!.workspaceId,
      req.body.timezone,
    );
    res.status(200).json(ok(result, 'Timezone updated'));
  } catch (err) {
    next(err);
  }
}
