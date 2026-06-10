import mongoose, { Document, Schema, Types } from 'mongoose';
import { PlanTier } from '../../types';

// ─── Workspace ────────────────────────────────────────────────────────────────

export interface IWorkspace extends Document {
  name: string;
  ownerUserId: Types.ObjectId;
  planTier: PlanTier;
  agencyClientName?: string;
  whiteLabelSettings: {
    logoUrl?: string;
    primaryColor?: string;
    reportTitle?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const workspaceSchema = new Schema<IWorkspace>(
  {
    name: { type: String, required: true, trim: true },
    ownerUserId: { type: Schema.Types.ObjectId, required: true, ref: 'User' },
    planTier: { type: String, enum: ['starter', 'pro', 'agency'], default: 'starter' },
    agencyClientName: { type: String },
    whiteLabelSettings: {
      logoUrl: { type: String },
      primaryColor: { type: String },
      reportTitle: { type: String },
    },
  },
  { timestamps: true },
);

export const Workspace = mongoose.model<IWorkspace>('Workspace', workspaceSchema);

// ─── User ──────────────────────────────────────────────────────────────────────

export interface IUser extends Document {
  email: string;
  passwordHash: string;
  planTier: PlanTier;
  workspaceId: Types.ObjectId;
  isEmailVerified: boolean;
  /** True once the user has connected at least one Reddit account */
  redditConnected: boolean;
  lastActiveAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true, select: false },
    planTier: { type: String, enum: ['starter', 'pro', 'agency'], default: 'starter' },
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace' },
    isEmailVerified: { type: Boolean, default: false },
    redditConnected: { type: Boolean, default: false },
    lastActiveAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

userSchema.index({ email: 1 });
userSchema.index({ workspaceId: 1 });

export const User = mongoose.model<IUser>('User', userSchema);

// ─── Refresh Token ─────────────────────────────────────────────────────────────

export interface IRefreshToken extends Document {
  userId: Types.ObjectId;
  token: string;
  expiresAt: Date;
  createdAt: Date;
}

const refreshTokenSchema = new Schema<IRefreshToken>(
  {
    userId: { type: Schema.Types.ObjectId, required: true, ref: 'User', index: true },
    token: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { timestamps: true },
);

export const RefreshToken = mongoose.model<IRefreshToken>('RefreshToken', refreshTokenSchema);
