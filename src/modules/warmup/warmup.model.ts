import mongoose, { Document, Schema, Types } from 'mongoose';
import { WarmupPhase, WarmupTaskStatus } from '../../types';

export type WarmupTaskType = 'browse' | 'upvote' | 'comment' | 'subscribe' | 'post';

export interface IWarmupTask extends Document {
  workspaceId: Types.ObjectId;
  accountId: Types.ObjectId;
  warmupPhase: WarmupPhase;
  taskType: WarmupTaskType;
  status: WarmupTaskStatus;
  subreddit: string;
  targetUrl?: string;
  content?: string;
  scheduledFor: Date;
  completedAt?: Date;
  failReason?: string;
  humanDelayMs: number;
  createdAt: Date;
  updatedAt: Date;
}

const warmupTaskSchema = new Schema<IWarmupTask>(
  {
    workspaceId: { type: Schema.Types.ObjectId, required: true, ref: 'Workspace' },
    accountId: { type: Schema.Types.ObjectId, required: true, ref: 'RedditAccount' },
    warmupPhase: { type: Number, enum: [1, 2, 3, 4, 5], required: true },
    taskType: {
      type: String,
      enum: ['browse', 'upvote', 'comment', 'subscribe', 'post'],
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed', 'skipped'],
      default: 'pending',
    },
    subreddit: { type: String, required: true, lowercase: true, trim: true },
    targetUrl: { type: String },
    content: { type: String },
    scheduledFor: { type: Date, required: true },
    completedAt: { type: Date },
    failReason: { type: String },
    humanDelayMs: { type: Number, default: 0 },
  },
  { timestamps: true },
);

warmupTaskSchema.index({ accountId: 1, status: 1, scheduledFor: 1 });
warmupTaskSchema.index({ workspaceId: 1, scheduledFor: 1 });

export const WarmupTask = mongoose.model<IWarmupTask>('WarmupTask', warmupTaskSchema);
