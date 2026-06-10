import mongoose, { Document, Schema, Types } from 'mongoose';
import { PostType, PostStatus } from '../../types';

export interface IComplianceChecklist {
  valueFirst: boolean;
  noSpamSignals: boolean;
  followsSubredditRules: boolean;
  appropriateFlairUsed: boolean;
  correctFormatUsed: boolean;
  disclosureRequired: boolean;
  disclosureIncluded: boolean;
  noHatefulContent: boolean;
  sourcesVerified: boolean;
  communityRelevant: boolean;
}

export interface IContentPiece extends Document {
  workspaceId: Types.ObjectId;
  accountId?: Types.ObjectId;
  campaignId?: Types.ObjectId;
  subreddit: string;
  postType: PostType;
  title: string;
  body: string;
  flair?: string;
  aiModel: string;
  generationPrompt?: string;
  /** Humanisation Quality Score 0–100 */
  humanizationQualityScore: number;
  /** AI Detection Score 0–100 (lower is better) */
  aiDetectionScore: number;
  complianceChecklist: IComplianceChecklist;
  status: PostStatus;
  rejectionReason?: string;
  redditPostId?: string;
  redditPostUrl?: string;
  generatedAt: Date;
  approvedAt?: Date;
  postedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const complianceChecklistSchema = new Schema<IComplianceChecklist>(
  {
    valueFirst: { type: Boolean, default: false },
    noSpamSignals: { type: Boolean, default: false },
    followsSubredditRules: { type: Boolean, default: false },
    appropriateFlairUsed: { type: Boolean, default: false },
    correctFormatUsed: { type: Boolean, default: false },
    disclosureRequired: { type: Boolean, default: false },
    disclosureIncluded: { type: Boolean, default: false },
    noHatefulContent: { type: Boolean, default: false },
    sourcesVerified: { type: Boolean, default: false },
    communityRelevant: { type: Boolean, default: false },
  },
  { _id: false },
);

const contentPieceSchema = new Schema<IContentPiece>(
  {
    workspaceId: { type: Schema.Types.ObjectId, required: true, ref: 'Workspace' },
    accountId: { type: Schema.Types.ObjectId, ref: 'RedditAccount' },
    campaignId: { type: Schema.Types.ObjectId, ref: 'Campaign' },
    subreddit: { type: String, required: true, lowercase: true, trim: true },
    postType: {
      type: String,
      enum: ['value_post', 'problem_aware', 'case_study', 'ama', 'resource_drop', 'comparison', 'direct_promotion'],
      required: true,
    },
    title: { type: String, required: true },
    body: { type: String, required: true },
    flair: { type: String },
    aiModel: { type: String, default: 'deepseek-chat' },
    generationPrompt: { type: String, select: false },
    humanizationQualityScore: { type: Number, default: 0, min: 0, max: 100 },
    aiDetectionScore: { type: Number, default: 0, min: 0, max: 100 },
    complianceChecklist: { type: complianceChecklistSchema, default: () => ({}) },
    status: {
      type: String,
      enum: ['draft', 'pending_approval', 'approved', 'scheduled', 'posted', 'failed', 'paused'],
      default: 'draft',
    },
    rejectionReason: { type: String },
    redditPostId: { type: String },
    redditPostUrl: { type: String },
    generatedAt: { type: Date, default: Date.now },
    approvedAt: { type: Date },
    postedAt: { type: Date },
  },
  { timestamps: true },
);

contentPieceSchema.index({ workspaceId: 1, status: 1 });
contentPieceSchema.index({ campaignId: 1, status: 1 });
contentPieceSchema.index({ workspaceId: 1, subreddit: 1 });

export const ContentPiece = mongoose.model<IContentPiece>('ContentPiece', contentPieceSchema);
