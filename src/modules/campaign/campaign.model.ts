import mongoose, { Document, Schema, Types } from 'mongoose';
import { CampaignObjective, CampaignStatus, ComplianceLevel } from '../../types';

export interface ICampaign extends Document {
  workspaceId: Types.ObjectId;
  name: string;
  description?: string;
  objective: CampaignObjective;
  status: CampaignStatus;
  targetSubreddits: string[];
  linkedAccountIds: Types.ObjectId[];
  complianceLevel: ComplianceLevel;
  utmCampaignId: string;
  schedule: {
    startDate: Date;
    endDate?: Date;
    postsPerDay: number;
    postingDays: number[];
    preferredHours: number[];
  };
  stats: {
    totalPlanned: number;
    postedCount: number;
    failedCount: number;
    totalUpvotes: number;
    totalComments: number;
    estimatedReach: number;
  };
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const campaignSchema = new Schema<ICampaign>(
  {
    workspaceId: { type: Schema.Types.ObjectId, required: true, ref: 'Workspace' },
    name: { type: String, required: true, trim: true },
    description: { type: String },
    objective: {
      type: String,
      enum: ['brand_awareness', 'lead_gen', 'traffic', 'community_building'],
      required: true,
    },
    status: {
      type: String,
      enum: ['draft', 'active', 'paused', 'completed', 'archived'],
      default: 'draft',
    },
    targetSubreddits: [{ type: String, lowercase: true, trim: true }],
    linkedAccountIds: [{ type: Schema.Types.ObjectId, ref: 'RedditAccount' }],
    complianceLevel: {
      type: String,
      enum: ['standard', 'strict', 'maximum'],
      default: 'standard',
    },
    utmCampaignId: { type: String, required: true, unique: true },
    schedule: {
      startDate: { type: Date, required: true },
      endDate: { type: Date },
      postsPerDay: { type: Number, default: 1, min: 1, max: 10 },
      postingDays: [{ type: Number, min: 0, max: 6 }],
      preferredHours: [{ type: Number, min: 0, max: 23 }],
    },
    stats: {
      totalPlanned: { type: Number, default: 0 },
      postedCount: { type: Number, default: 0 },
      failedCount: { type: Number, default: 0 },
      totalUpvotes: { type: Number, default: 0 },
      totalComments: { type: Number, default: 0 },
      estimatedReach: { type: Number, default: 0 },
    },
    createdBy: { type: Schema.Types.ObjectId, required: true, ref: 'User' },
  },
  { timestamps: true },
);

campaignSchema.index({ workspaceId: 1, status: 1 });
campaignSchema.index({ workspaceId: 1, 'schedule.startDate': 1 });

export const Campaign = mongoose.model<ICampaign>('Campaign', campaignSchema);
