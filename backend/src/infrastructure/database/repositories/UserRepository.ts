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
      lastLoginAt: user.lastLoginAt,
    });

    const savedModel = await userModel.save();
    return this.toDomain(savedModel);
  }

  async findById(id: string): Promise<User | null> {
    const model = await UserModel.findById(id);
    return model ? this.toDomain(model) : null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const model = await UserModel.findOne({ email });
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
        lastLoginAt: user.lastLoginAt,
      },
      { new: true }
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
