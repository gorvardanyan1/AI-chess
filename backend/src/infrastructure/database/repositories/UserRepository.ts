import { User, UserRole } from '../../../domain/entities/User.entity';
import { IUserRepository } from '../../../domain/repositories/IUserRepository';
import { User as UserModel, IUser } from '../../../models/User.model';

export class UserRepository implements IUserRepository {
  private toDomain(model: IUser): User {
    return User.fromPersistence({
      id: model._id.toString(),
      username: model.username,
      email: model.email,
      password: model.password,
      role: model.role as UserRole,
      rating: model.rating,
      gamesPlayed: model.gamesPlayed,
      gamesWon: model.gamesWon,
      gamesLost: model.gamesLost,
      gamesDrawn: model.gamesDrawn,
      isActive: model.isActive,
      isEmailVerified: model.isEmailVerified,
      // Documents created before tokenVersion existed have no value stored.
      tokenVersion: model.tokenVersion ?? 0,
      lastLoginAt: model.lastLoginAt,
      createdAt: model.createdAt,
      updatedAt: model.updatedAt,
    });
  }

  async create(user: User): Promise<User> {
    const userModel = new UserModel({
      username: user.username,
      email: user.email,
      password: user.password,
      role: user.role,
      rating: user.rating,
      gamesPlayed: user.gamesPlayed,
      gamesWon: user.gamesWon,
      gamesLost: user.gamesLost,
      gamesDrawn: user.gamesDrawn,
      isActive: user.isActive,
      isEmailVerified: user.isEmailVerified,
      tokenVersion: user.tokenVersion,
      lastLoginAt: user.lastLoginAt,
    });

    const savedModel = await userModel.save();
    return this.toDomain(savedModel);
  }

  async findById(id: string): Promise<User | null> {
    // Password hash included: callers commonly pass the loaded entity to
    // update(), which persists every field including password.
    const model = await UserModel.findById(id).select('+password');
    return model ? this.toDomain(model) : null;
  }

  async findByEmail(email: string): Promise<User | null> {
    // Password hash is required by LoginUserUseCase to verify credentials.
    const model = await UserModel.findOne({ email }).select('+password');
    return model ? this.toDomain(model) : null;
  }

  async findByUsername(username: string): Promise<User | null> {
    const model = await UserModel.findOne({ username });
    return model ? this.toDomain(model) : null;
  }

  async findAll(page: number, limit: number): Promise<{ users: User[]; total: number }> {
    const skip = (page - 1) * limit;
    const [models, total] = await Promise.all([
      UserModel.find().skip(skip).limit(limit).sort({ createdAt: -1 }),
      UserModel.countDocuments(),
    ]);

    return {
      users: models.map((model) => this.toDomain(model)),
      total,
    };
  }

  async findByRole(role: UserRole, page: number, limit: number): Promise<{ users: User[]; total: number }> {
    const skip = (page - 1) * limit;
    const [models, total] = await Promise.all([
      UserModel.find({ role }).skip(skip).limit(limit).sort({ createdAt: -1 }),
      UserModel.countDocuments({ role }),
    ]);

    return {
      users: models.map((model) => this.toDomain(model)),
      total,
    };
  }

  async countActiveSince(since: Date): Promise<number> {
    return UserModel.countDocuments({ isActive: true, lastLoginAt: { $gte: since } });
  }

  async countCreatedSince(since: Date): Promise<number> {
    return UserModel.countDocuments({ createdAt: { $gte: since } });
  }

  async averageRating(): Promise<number> {
    const [result] = await UserModel.aggregate<{ avg: number }>([
      { $group: { _id: null, avg: { $avg: '$rating' } } },
    ]);
    return result ? Math.round(result.avg) : 0;
  }

  async update(user: User): Promise<User> {
    const model = await UserModel.findByIdAndUpdate(
      user.id,
      {
        username: user.username,
        email: user.email,
        password: user.password,
        role: user.role,
        rating: user.rating,
        gamesPlayed: user.gamesPlayed,
        gamesWon: user.gamesWon,
        gamesLost: user.gamesLost,
        gamesDrawn: user.gamesDrawn,
        isActive: user.isActive,
        isEmailVerified: user.isEmailVerified,
        tokenVersion: user.tokenVersion,
        lastLoginAt: user.lastLoginAt,
      },
      { returnDocument: 'after' }
    );

    if (!model) {
      throw new Error('User not found');
    }

    return this.toDomain(model);
  }

  async delete(id: string): Promise<boolean> {
    const result = await UserModel.findByIdAndDelete(id);
    return result !== null;
  }

  async exists(email: string, username: string): Promise<boolean> {
    const count = await UserModel.countDocuments({
      $or: [{ email }, { username }],
    });
    return count > 0;
  }
}
