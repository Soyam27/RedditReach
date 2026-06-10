import mongoose, { Document, Schema, Types } from 'mongoose';

export interface ISafetyProfile extends Document {
  workspaceId: Types.ObjectId;
  accountId: Types.ObjectId;
  dailyPostLimit: number;
  dailyCommentLimit: number;
  minDelayBetweenActionsMs: number;
  maxDelayBetweenActionsMs: number;
  activeHoursStart: number;
  activeHoursEnd: number;
  timezone: string;
  /** AES-256-GCM encrypted proxy URL */
  proxyUrl?: string;
  rotateUserAgent: boolean;
  sessionConfig: {
    maxSessionDurationMin: number;
    breakBetweenSessionsMin: number;
  };
  riskFlags: string[];
  lastSafetyCheck: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface IAccountHealthLog extends Document {
  workspaceId: Types.ObjectId;
  accountId: Types.ObjectId;
  checkedAt: Date;
  shadowBanned: boolean;
  suspended: boolean;
  karmaPost: number;
  karmaComment: number;
  healthScore: number;
  suspensionRiskScore: number;
  flags: string[];
}

const safetyProfileSchema = new Schema<ISafetyProfile>(
  {
    workspaceId: { type: Schema.Types.ObjectId, required: true, ref: 'Workspace' },
    accountId: { type: Schema.Types.ObjectId, required: true, unique: true, ref: 'RedditAccount' },
    dailyPostLimit: { type: Number, default: 2 },
    dailyCommentLimit: { type: Number, default: 10 },
    minDelayBetweenActionsMs: { type: Number, default: 30_000 },
    maxDelayBetweenActionsMs: { type: Number, default: 120_000 },
    activeHoursStart: { type: Number, default: 8 },
    activeHoursEnd: { type: Number, default: 22 },
    timezone: { type: String, default: 'Asia/Kolkata' },
    proxyUrl: { type: String, select: false },
    rotateUserAgent: { type: Boolean, default: true },
    sessionConfig: {
      maxSessionDurationMin: { type: Number, default: 60 },
      breakBetweenSessionsMin: { type: Number, default: 30 },
    },
    riskFlags: [{ type: String }],
    lastSafetyCheck: { type: Date, default: null },
  },
  { timestamps: true },
);

const accountHealthLogSchema = new Schema<IAccountHealthLog>({
  workspaceId: { type: Schema.Types.ObjectId, required: true, ref: 'Workspace' },
  accountId: { type: Schema.Types.ObjectId, required: true, ref: 'RedditAccount', index: true },
  checkedAt: { type: Date, default: Date.now },
  shadowBanned: { type: Boolean, default: false },
  suspended: { type: Boolean, default: false },
  karmaPost: { type: Number, default: 0 },
  karmaComment: { type: Number, default: 0 },
  healthScore: { type: Number, default: 100, min: 0, max: 100 },
  suspensionRiskScore: { type: Number, default: 0, min: 0, max: 100 },
  flags: [{ type: String }],
});

accountHealthLogSchema.index({ accountId: 1, checkedAt: -1 });

export const SafetyProfile = mongoose.model<ISafetyProfile>('SafetyProfile', safetyProfileSchema);
export const AccountHealthLog = mongoose.model<IAccountHealthLog>(
  'AccountHealthLog',
  accountHealthLogSchema,
);
