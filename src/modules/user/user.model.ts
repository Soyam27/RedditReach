import mongoose, { Document, Schema, Types } from 'mongoose';

/**
 * Extended user profile — stored separately from the auth User document
 * so it can hold onboarding state, preferences, etc.
 */
export interface IUserProfile extends Document {
  userId: Types.ObjectId;
  workspaceId: Types.ObjectId;
  /** True once the user has connected at least one Reddit account */
  redditConnected: boolean;
  onboardingCompleted: boolean;
  timezone: string;
  createdAt: Date;
  updatedAt: Date;
}

const userProfileSchema = new Schema<IUserProfile>(
  {
    userId: { type: Schema.Types.ObjectId, required: true, unique: true, ref: 'User' },
    workspaceId: { type: Schema.Types.ObjectId, required: true, ref: 'Workspace' },
    redditConnected: { type: Boolean, default: false },
    onboardingCompleted: { type: Boolean, default: false },
    timezone: { type: String, default: 'Asia/Kolkata' },
  },
  { timestamps: true },
);

userProfileSchema.index({ workspaceId: 1 });

export const UserProfile = mongoose.model<IUserProfile>('UserProfile', userProfileSchema);
