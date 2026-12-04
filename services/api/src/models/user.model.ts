import mongoose, { Schema, Document, Model } from 'mongoose';
import { UserRole } from '@campusnav/shared';

export interface IUser extends Document {
  email: string;
  passwordHash: string;
  fullName: string;
  role: UserRole;
  isEmailVerified: boolean;
  accessibilityPreference: boolean;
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
      index: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
    },
    role: {
      type: String,
      enum: Object.values(UserRole),
      default: UserRole.STUDENT,
      required: true,
    },
    isEmailVerified: {
      type: Boolean,
      default: true,
      required: true,
    },
    accessibilityPreference: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  },
);

// Compound index for fast role and verification queries
userSchema.index({ role: 1, isEmailVerified: 1 });

export const UserModel: Model<IUser> =
  mongoose.models['User'] || mongoose.model<IUser>('User', userSchema);
