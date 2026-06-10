import { Response, NextFunction } from 'express';
import * as ContentService from './content.service';
import { AuthRequest } from '../../types';
import { ok, paginationDefaults } from '../../utils';
import { PostStatus } from '../../types';

export async function generate(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const piece = await ContentService.generateContent({
      workspaceId: req.user!.workspaceId,
      ...req.body,
    });
    res.status(201).json(ok(piece, 'Content generated'));
  } catch (err) {
    next(err);
  }
}

export async function list(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { page, limit } = paginationDefaults(req.query);
    const result = await ContentService.getContent(
      req.user!.workspaceId,
      {
        status: req.query.status as PostStatus | undefined,
        subreddit: req.query.subreddit as string | undefined,
        campaignId: req.query.campaignId as string | undefined,
      },
      page,
      limit,
    );
    res.status(200).json(ok(result));
  } catch (err) {
    next(err);
  }
}

export async function get(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const piece = await ContentService.getContentById(req.user!.workspaceId, req.params.id);
    res.status(200).json(ok(piece));
  } catch (err) {
    next(err);
  }
}

export async function approve(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const piece = await ContentService.approveContent(req.user!.workspaceId, req.params.id);
    res.status(200).json(ok(piece, 'Content approved'));
  } catch (err) {
    next(err);
  }
}

export async function reject(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const piece = await ContentService.rejectContent(
      req.user!.workspaceId,
      req.params.id,
      req.body.reason ?? '',
    );
    res.status(200).json(ok(piece, 'Content sent back to draft'));
  } catch (err) {
    next(err);
  }
}

export async function remove(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    await ContentService.deleteContent(req.user!.workspaceId, req.params.id);
    res.status(200).json(ok(null, 'Content deleted'));
  } catch (err) {
    next(err);
  }
}
