import { Campaign } from './campaign.model';
import { ContentPiece } from '../content/content.model';
import { AppError } from '../../middleware/error.middleware';
import { generateUtmCampaignId } from '../../utils';
import { CampaignObjective, CampaignStatus, ComplianceLevel } from '../../types';

export interface CreateCampaignInput {
  workspaceId: string;
  createdBy: string;
  name: string;
  description?: string;
  objective: CampaignObjective;
  targetSubreddits: string[];
  linkedAccountIds: string[];
  complianceLevel?: ComplianceLevel;
  schedule: {
    startDate: string | Date;
    endDate?: string | Date;
    postsPerDay: number;
    postingDays: number[];
    preferredHours: number[];
  };
}

export async function createCampaign(input: CreateCampaignInput) {
  const utmCampaignId = generateUtmCampaignId(input.name);

  const campaign = await Campaign.create({
    workspaceId: input.workspaceId,
    createdBy: input.createdBy,
    name: input.name,
    description: input.description,
    objective: input.objective,
    status: 'draft',
    targetSubreddits: input.targetSubreddits.map((s) => s.toLowerCase()),
    linkedAccountIds: input.linkedAccountIds,
    complianceLevel: input.complianceLevel ?? 'standard',
    utmCampaignId,
    schedule: {
      startDate: new Date(input.schedule.startDate),
      endDate: input.schedule.endDate ? new Date(input.schedule.endDate) : undefined,
      postsPerDay: input.schedule.postsPerDay,
      postingDays: input.schedule.postingDays,
      preferredHours: input.schedule.preferredHours,
    },
  });

  return campaign;
}

export async function getCampaigns(
  workspaceId: string,
  status?: CampaignStatus,
  page = 1,
  limit = 20,
) {
  const filter: any = { workspaceId };
  if (status) filter.status = status;

  const skip = (page - 1) * limit;
  const [campaigns, total] = await Promise.all([
    Campaign.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Campaign.countDocuments(filter),
  ]);

  return { campaigns, total, page, limit };
}

export async function getCampaignById(workspaceId: string, id: string) {
  const campaign = await Campaign.findOne({ _id: id, workspaceId });
  if (!campaign) throw new AppError(404, 'Campaign not found');
  return campaign;
}

export async function updateCampaign(
  workspaceId: string,
  id: string,
  updates: Partial<{
    name: string;
    description: string;
    targetSubreddits: string[];
    linkedAccountIds: string[];
    complianceLevel: ComplianceLevel;
    schedule: CreateCampaignInput['schedule'];
  }>,
) {
  const campaign = await Campaign.findOne({ _id: id, workspaceId });
  if (!campaign) throw new AppError(404, 'Campaign not found');

  if (campaign.status === 'active') {
    throw new AppError(400, 'Pause the campaign before editing it');
  }

  if (updates.targetSubreddits) {
    updates.targetSubreddits = updates.targetSubreddits.map((s) => s.toLowerCase());
  }

  Object.assign(campaign, updates);
  await campaign.save();
  return campaign;
}

export async function changeCampaignStatus(
  workspaceId: string,
  id: string,
  newStatus: CampaignStatus,
) {
  const campaign = await Campaign.findOne({ _id: id, workspaceId });
  if (!campaign) throw new AppError(404, 'Campaign not found');

  const allowed: Record<CampaignStatus, CampaignStatus[]> = {
    draft: ['active', 'archived'],
    active: ['paused', 'completed', 'archived'],
    paused: ['active', 'archived'],
    completed: ['archived'],
    archived: [],
  };

  if (!allowed[campaign.status].includes(newStatus)) {
    throw new AppError(400, `Cannot move campaign from ${campaign.status} to ${newStatus}`);
  }

  campaign.status = newStatus;
  await campaign.save();
  return campaign;
}

export async function getCampaignStats(workspaceId: string, id: string) {
  const campaign = await Campaign.findOne({ _id: id, workspaceId });
  if (!campaign) throw new AppError(404, 'Campaign not found');

  const [approved, posted, failed] = await Promise.all([
    ContentPiece.countDocuments({ campaignId: id, status: 'approved' }),
    ContentPiece.countDocuments({ campaignId: id, status: 'posted' }),
    ContentPiece.countDocuments({ campaignId: id, status: 'failed' }),
  ]);

  return {
    campaign: campaign.toObject(),
    contentStats: { approved, posted, failed },
  };
}
