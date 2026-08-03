import mongoose, { Document, Schema } from 'mongoose';

export interface IBlockedEmail extends Document {
  email: string;
  reason?: string;
  blockedBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const BlockedEmailSchema = new Schema<IBlockedEmail>(
  {
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      trim: true,
      lowercase: true,
    },
    reason: {
      type: String,
      trim: true,
      maxlength: [500, 'Reason must be less than 500 characters'],
    },
    blockedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

export const BlockedEmail = mongoose.model<IBlockedEmail>('BlockedEmail', BlockedEmailSchema);
