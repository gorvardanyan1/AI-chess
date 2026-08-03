import { BlockedEmail, normalizeEmail } from '../../../domain/entities/BlockedEmail.entity';
import { IBlockedEmailRepository } from '../../../domain/repositories/IBlockedEmailRepository';
import { BlockedEmail as BlockedEmailModel, IBlockedEmail } from '../../../models/BlockedEmail.model';

export class BlockedEmailRepository implements IBlockedEmailRepository {
  private toDomain(model: IBlockedEmail): BlockedEmail {
    return BlockedEmail.fromPersistence({
      id: model._id.toString(),
      email: model.email,
      reason: model.reason,
      blockedBy: model.blockedBy.toString(),
      createdAt: model.createdAt,
    });
  }

  async create(blocked: BlockedEmail): Promise<BlockedEmail> {
    const model = new BlockedEmailModel({
      email: blocked.email,
      reason: blocked.reason,
      blockedBy: blocked.blockedBy,
    });

    const saved = await model.save();
    return this.toDomain(saved);
  }

  async findByEmail(email: string): Promise<BlockedEmail | null> {
    const model = await BlockedEmailModel.findOne({ email: normalizeEmail(email) });
    return model ? this.toDomain(model) : null;
  }

  async isBlocked(email: string): Promise<boolean> {
    const count = await BlockedEmailModel.countDocuments({ email: normalizeEmail(email) });
    return count > 0;
  }

  async findAll(page: number, limit: number): Promise<{ blocked: BlockedEmail[]; total: number }> {
    const skip = (page - 1) * limit;
    const [models, total] = await Promise.all([
      BlockedEmailModel.find().skip(skip).limit(limit).sort({ createdAt: -1 }),
      BlockedEmailModel.countDocuments(),
    ]);

    return {
      blocked: models.map((model) => this.toDomain(model)),
      total,
    };
  }

  async delete(id: string): Promise<boolean> {
    const result = await BlockedEmailModel.findByIdAndDelete(id);
    return result !== null;
  }

  async deleteByEmail(email: string): Promise<boolean> {
    const result = await BlockedEmailModel.findOneAndDelete({ email: normalizeEmail(email) });
    return result !== null;
  }
}
