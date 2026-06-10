import { Response, NextFunction } from 'express';
import * as CampaignService from './campaign.service';
import { AuthRequest } from '../../types';
import { ok, paginationDefaults } from '../../utils';
import { CampaignStatus } from '../../types';

export async function create(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const campaign = await CampaignService.createCampaign({
      workspaceId: req.user!.workspaceId,
      createdBy: req.user!.userId,
      ...req.body,
    });
    res.status(201).json(ok(campaign, 'Campaign created'));
  } catch (err) {
    next(err);
  }
}

export async function list(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { page, limit } = paginationDefaults(req.query);
    const result = await CampaignService.getCampaigns(
      req.user!.workspaceId,
      req.query.status as CampaignStatus | undefined,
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
    const campaign = await CampaignService.getCampaignById(req.user!.workspaceId, req.params.id);
    res.status(200).json(ok(campaign));
  } catch (err) {
    next(err);
  }
}

export async function update(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const campaign = await CampaignService.updateCampaign(
      req.user!.workspaceId,
      req.params.id,
      req.body,
    );
    res.status(200).json(ok(campaign, 'Campaign updated'));
  } catch (err) {
    next(err);
  }
}

export async function changeStatus(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const campaign = await CampaignService.changeCampaignStatus(
      req.user!.workspaceId,
      req.params.id,
      req.body.status as CampaignStatus,
    );
    res.status(200).json(ok(campaign, `Campaign ${campaign.status}`));
  } catch (err) {
    next(err);
  }
}

export async function stats(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await CampaignService.getCampaignStats(req.user!.workspaceId, req.params.id);
    res.status(200).json(ok(result));
  } catch (err) {
    next(err);
  }
}
