import { Response, NextFunction } from 'express';
import * as SubredditService from './subreddit.service';
import { AuthRequest } from '../../types';
import { ok, paginationDefaults } from '../../utils';

export async function analyze(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const profile = await SubredditService.analyzeSubreddit(
      req.user!.workspaceId,
      req.params.subredditName,
    );
    res.status(200).json(ok(profile, `r/${req.params.subredditName} analyzed`));
  } catch (err) {
    next(err);
  }
}

export async function list(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { page, limit } = paginationDefaults(req.query);
    const result = await SubredditService.getProfiles(req.user!.workspaceId, page, limit);
    res.status(200).json(ok(result));
  } catch (err) {
    next(err);
  }
}

export async function get(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const profile = await SubredditService.getProfile(
      req.user!.workspaceId,
      req.params.subredditName,
    );
    res.status(200).json(ok(profile));
  } catch (err) {
    next(err);
  }
}

export async function remove(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    await SubredditService.deleteProfile(req.user!.workspaceId, req.params.subredditName);
    res.status(200).json(ok(null, 'Profile deleted'));
  } catch (err) {
    next(err);
  }
}
