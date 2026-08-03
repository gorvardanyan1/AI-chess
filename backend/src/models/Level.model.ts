import mongoose, { Document, Schema } from 'mongoose';
import { LocalizedText } from '../domain/entities/LocalizedText';

export interface ILevel extends Document {
  title: LocalizedText;
  description: LocalizedText;
  order: number;
  isPublished: boolean;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const LocalizedTextSchema = new Schema<LocalizedText>(
  {
    en: { type: String, trim: true },
    ru: { type: String, trim: true },
    hy: { type: String, trim: true },
  },
  { _id: false }
);

const LevelSchema = new Schema<ILevel>(
  {
    title: {
      type: LocalizedTextSchema,
      required: [true, 'Title is required'],
      validate: {
        validator: (v: LocalizedText): boolean => Boolean(v?.en?.trim()),
        message: 'An English title is required',
      },
    },
    description: {
      type: LocalizedTextSchema,
      default: (): LocalizedText => ({}),
    },
    order: { type: Number, default: 0 },
    isPublished: { type: Boolean, default: false },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

LevelSchema.index({ order: 1 });

export const Level = mongoose.model<ILevel>('Level', LevelSchema);
