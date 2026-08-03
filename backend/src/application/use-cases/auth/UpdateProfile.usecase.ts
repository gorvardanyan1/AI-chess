import { IUserRepository } from '../../../domain/repositories/IUserRepository';
import { UpdateProfileDTO } from '../../dto/auth.dto';
import { User } from '../../../domain/entities/User.entity';

/**
 * Self-serve profile edits. Deliberately narrower than UpdateUserUseCase:
 * that one also accepts role and isActive, which a user must never be able
 * to set on themselves, so this path only ever touches the username.
 */
export class UpdateProfileUseCase {
  constructor(private userRepository: IUserRepository) {}

  async execute(userId: string, dto: UpdateProfileDTO): Promise<User> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    const username = dto.username.trim();

    if (username.length < 3 || username.length > 20) {
      throw new Error('Username must be 3-20 characters');
    }

    if (username === user.username) {
      return user;
    }

    const existingUser = await this.userRepository.findByUsername(username);
    if (existingUser) {
      throw new Error('Username already in use');
    }

    user.updateUsername(username);

    return this.userRepository.update(user);
  }
}
