import mongoose, { Document, Schema } from 'mongoose';

export interface IUser extends Document {
  username: string;
  email: string;
  password: string;
  role: 'user' | 'admin' | 'manager';
  rating: number;
  gamesPlayed: number;
  gamesWon: number;
  gamesLost: number;
  gamesDrawn: number;
  isActive: boolean;
  isEmailVerified: boolean;
  tokenVersion: number;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    username: {
      type: String,
      required: [true, 'Username is required'],
      unique: true,
      trim: true,
      minlength: [3, 'Username must be at least 3 characters'],
      maxlength: [20, 'Username must be less than 20 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    role: {
      type: String,
      enum: ['user', 'admin', 'manager'],
      default: 'user',
    },
    rating: {
      type: Number,
      default: 1200,
      min: [0, 'Rating cannot be negative'],
    },
    gamesPlayed: {
      type: Number,
      default: 0,
      min: [0, 'Games played cannot be negative'],
    },
    gamesWon: {
      type: Number,
      default: 0,
      min: [0, 'Games won cannot be negative'],
    },
    gamesLost: {
      type: Number,
      default: 0,
      min: [0, 'Games lost cannot be negative'],
    },
    gamesDrawn: {
      type: Number,
      default: 0,
      min: [0, 'Games drawn cannot be negative'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    // Bumped on password change / forced sign-out to invalidate tokens minted
    // earlier. Documents predating this field read back as 0, which matches
    // the default baked into freshly issued tokens.
    tokenVersion: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastLoginAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        const { password, ...rest } = ret;
        return rest;
      },
    },
  }
);

// email/username already get unique indexes from `unique: true` above.
UserSchema.index({ rating: -1 });

export const User = mongoose.model<IUser>('User', UserSchema);
