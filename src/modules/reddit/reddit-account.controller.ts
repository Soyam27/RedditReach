import { Request, Response, NextFunction } from 'express';
import * as RedditService from './reddit-account.service';
import { AuthRequest } from '../../types';
import { ok } from '../../utils';
import { env } from '../../config/env';

export async function authorize(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const url = RedditService.getOAuthUrl(req.user!.userId, req.user!.workspaceId);
    res.status(200).json(ok({ url }, 'Redirect to this URL to connect your Reddit account'));
  } catch (err) {
    next(err);
  }
}

export async function callback(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { code, state, error } = req.query as Record<string, string>;

    if (error) {
      res.redirect(`${env.CLIENT_ORIGIN}/dashboard/accounts?reddit_error=${error}`);
      return;
    }

    if (!code || !state) {
      res.redirect(`${env.CLIENT_ORIGIN}/dashboard/accounts?reddit_error=missing_params`);
      return;
    }

    await RedditService.handleOAuthCallback(code, state);
    res.redirect(`${env.CLIENT_ORIGIN}/dashboard/accounts?reddit_connected=1`);
  } catch (err) {
    next(err);
  }
}

export async function listAccounts(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const accounts = await RedditService.getAccounts(req.user!.workspaceId);
    res.status(200).json(ok(accounts));
  } catch (err) {
    next(err);
  }
}

export async function disconnectAccount(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    await RedditService.disconnectAccount(req.params.accountId, req.user!.workspaceId);
    res.status(200).json(ok(null, 'Reddit account disconnected'));
  } catch (err) {
    next(err);
  }
}
