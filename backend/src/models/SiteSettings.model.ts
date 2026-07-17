import mongoose, { Document, Schema } from 'mongoose';

export interface ISiteSettings extends Document {
  siteName: string;
  siteDescription: string;
  maintenanceMode: boolean;
  allowRegistration: boolean;
  requireEmailVerification: boolean;
  maxConcurrentGames: number;
  defaultTimeControl: {
    initial: number;
    increment: number;
  };
  aiDifficulty: {
    min: number;
    max: number;
    default: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

const SiteSettingsSchema = new Schema<ISiteSettings>(
  {
    siteName: {
      type: String,
      required: [true, 'Site name is required'],
      default: 'AI Chess',
    },
    siteDescription: {
      type: String,
      required: [true, 'Site description is required'],
      default: 'Play chess against AI and other players',
    },
    maintenanceMode: {
      type: Boolean,
      default: false,
    },
    allowRegistration: {
      type: Boolean,
      default: true,
    },
    requireEmailVerification: {
      type: Boolean,
      default: false,
    },
    maxConcurrentGames: {
      type: Number,
      default: 5,
      min: [1, 'Max concurrent games must be at least 1'],
    },
    defaultTimeControl: {
      initial: {
        type: Number,
        default: 600,
        min: [0, 'Initial time cannot be negative'],
      },
      increment: {
        type: Number,
        default: 5,
        min: [0, 'Increment cannot be negative'],
      },
    },
    aiDifficulty: {
      min: {
        type: Number,
        default: 1,
        min: [1, 'Min difficulty must be at least 1'],
      },
      max: {
        type: Number,
        default: 10,
        min: [1, 'Max difficulty must be at least 1'],
      },
      default: {
        type: Number,
        default: 5,
        min: [1, 'Default difficulty must be at least 1'],
      },
    },
  },
  {
    timestamps: true,
  }
);

export const SiteSettings = mongoose.model<ISiteSettings>('SiteSettings', SiteSettingsSchema);
