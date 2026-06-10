import mongoose, { Document, Schema, Types } from 'mongoose';
import { WarmupPhase } from '../../types';

export interface IRedditAccount extends Document {
  workspaceId: Types.ObjectId;
  userId: Types.ObjectId;
  redditUsername: string;
  /** AES-256-GCM encrypted Reddit access token */
  accessToken: string;
  /** AES-256-GCM encrypted Reddit refresh token */
  refreshToken: string;
  tokenExpiresAt: Date;
  scopes: string[];
  karmaPost: number;
  karmaComment: number;
  accountAgeDays: number;
  warmupPhase: WarmupPhase;
  warmupPhaseStartDate: Date;
  healthScore: number;
  suspensionRiskScore: number;
  shadowBanned: boolean;
  lastHealthCheck: Date | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const redditAccountSchema = new Schema<IRedditAccount>(
  {
    workspaceId: { type: Schema.Types.ObjectId, required: true, ref: 'Workspace' },
    userId: { type: Schema.Types.ObjectId, required: true, ref: 'User' },
    redditUsername: { type: String, required: true, trim: true },
    accessToken: { type: String, required: true, select: false },
    refreshToken: { type: String, required: true, select: false },
    tokenExpiresAt: { type: Date, required: true },
    scopes: [{ type: String }],
    karmaPost: { type: Number, default: 0 },
    karmaComment: { type: Number, default: 0 },
    accountAgeDays: { type: Number, default: 0 },
    warmupPhase: { type: Number, enum: [1, 2, 3, 4, 5], default: 1 },
    warmupPhaseStartDate: { type: Date, default: Date.now },
    healthScore: { type: Number, default: 100, min: 0, max: 100 },
    suspensionRiskScore: { type: Number, default: 0, min: 0, max: 100 },
    shadowBanned: { type: Boolean, default: false },
    lastHealthCheck: { type: Date, default: null },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

redditAccountSchema.index({ workspaceId: 1, isActive: 1 });
redditAccountSchema.index({ workspaceId: 1, redditUsername: 1 }, { unique: true });

export const RedditAccount = mongoose.model<IRedditAccount>('RedditAccount', redditAccountSchema);
