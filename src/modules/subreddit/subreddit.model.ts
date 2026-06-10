import mongoose, { Document, Schema, Types } from 'mongoose';

export interface ISubredditProfile extends Document {
  workspaceId: Types.ObjectId;
  subredditName: string;
  displayName: string;
  description: string;
  subscriberCount: number;
  activeUsersNow: number;
  /** Promotion Viability Score 0–100 */
  promotionViabilityScore: number;
  rulesSummary: string;
  postingRestrictions: {
    requiresFlair: boolean;
    linkPostsAllowed: boolean;
    imagePostsAllowed: boolean;
    minAccountAgeDays: number;
    minKarma: number;
    noPromotionAllowed: boolean;
  };
  bestPostingTimes: Array<{ dayOfWeek: number; hour: number; avgEngagement: number }>;
  moderatorCount: number;
  isNSFW: boolean;
  isPrivate: boolean;
  trendData: Array<{ recordedAt: Date; subscriberCount: number; activeUsers: number }>;
  lastAnalyzed: Date;
  createdAt: Date;
  updatedAt: Date;
}

const subredditProfileSchema = new Schema<ISubredditProfile>(
  {
    workspaceId: { type: Schema.Types.ObjectId, required: true, ref: 'Workspace' },
    subredditName: { type: String, required: true, lowercase: true, trim: true },
    displayName: { type: String, default: '' },
    description: { type: String, default: '' },
    subscriberCount: { type: Number, default: 0 },
    activeUsersNow: { type: Number, default: 0 },
    promotionViabilityScore: { type: Number, default: 0, min: 0, max: 100 },
    rulesSummary: { type: String, default: '' },
    postingRestrictions: {
      requiresFlair: { type: Boolean, default: false },
      linkPostsAllowed: { type: Boolean, default: true },
      imagePostsAllowed: { type: Boolean, default: true },
      minAccountAgeDays: { type: Number, default: 0 },
      minKarma: { type: Number, default: 0 },
      noPromotionAllowed: { type: Boolean, default: false },
    },
    bestPostingTimes: [
      {
        dayOfWeek: Number,
        hour: Number,
        avgEngagement: Number,
      },
    ],
    moderatorCount: { type: Number, default: 0 },
    isNSFW: { type: Boolean, default: false },
    isPrivate: { type: Boolean, default: false },
    trendData: [
      {
        recordedAt: { type: Date, default: Date.now },
        subscriberCount: Number,
        activeUsers: Number,
      },
    ],
    lastAnalyzed: { type: Date, default: null },
  },
  { timestamps: true },
);

subredditProfileSchema.index({ workspaceId: 1, subredditName: 1 }, { unique: true });
subredditProfileSchema.index({ promotionViabilityScore: -1 });

export const SubredditProfile = mongoose.model<ISubredditProfile>(
  'SubredditProfile',
  subredditProfileSchema,
);
