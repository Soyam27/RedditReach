import { Request } from 'express';

export interface AuthPayload {
  userId: string;
  email: string;
  workspaceId: string;
  planTier: PlanTier;
  redditConnected: boolean;
}

export interface AuthRequest extends Request {
  user?: AuthPayload;
  params: { [key: string]: string };
}

export type PlanTier = 'starter' | 'pro' | 'agency';

export type WarmupPhase = 1 | 2 | 3 | 4 | 5;

export type WarmupTaskStatus = 'pending' | 'completed' | 'failed' | 'skipped';

export type PostType =
  | 'value_post'
  | 'problem_aware'
  | 'case_study'
  | 'ama'
  | 'resource_drop'
  | 'comparison'
  | 'direct_promotion';

export type PostStatus =
  | 'draft'
  | 'pending_approval'
  | 'approved'
  | 'scheduled'
  | 'posted'
  | 'failed'
  | 'paused';

export type SurvivalStatus = 'live' | 'removed' | 'shadowbanned' | 'unknown';

export type CampaignObjective =
  | 'brand_awareness'
  | 'lead_gen'
  | 'traffic'
  | 'community_building';

export type CampaignStatus =
  | 'draft'
  | 'active'
  | 'paused'
  | 'completed'
  | 'archived';

export type ComplianceLevel = 'standard' | 'strict' | 'maximum';

export type CommunityTone = 'formal' | 'casual' | 'technical' | 'humorous';

export type LeadPipelineStage =
  | 'new'
  | 'contacted'
  | 'qualified'
  | 'converted'
  | 'lost';

export type SignalType =
  | 'direct_dm'
  | 'comment_intent'
  | 'utm_click'
  | 'profile_visit'
  | 'high_karma_upvote'
  | 'recommendation_request'
  | 'post_save'
  | 'cross_post';

export type AlertType =
  | 'rule_change'
  | 'ban_risk'
  | 'lead_signal'
  | 'post_removed'
  | 'shadow_ban'
  | 'competitor_activity'
  | 'warmup_phase_unlocked';

export type OpportunityStatus = 'new' | 'actioned' | 'dismissed' | 'expired';

export interface PaginationQuery {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}
