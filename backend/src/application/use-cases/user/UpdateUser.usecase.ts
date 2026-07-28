import { IUserRepository } from '../../../domain/repositories/IUserRepository';
import { UpdateUserDTO, UserResponseDTO } from '../../dto/user.dto';
import { UserRole } from '../../../domain/entities/User.entity';

export class UpdateUserUseCase {
  constructor(private userRepository: IUserRepository) {}

  async execute(userId: string, dto: UpdateUserDTO): Promise<UserResponseDTO> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    // Check if email is being changed and already exists
    if (dto.email && dto.email !== user.email) {
      const existingUser = await this.userRepository.findByEmail(dto.email);
      if (existingUser) {
        throw new Error('Email already in use');
      }
      user.updateEmail(dto.email);
    }

    // Check if username is being changed and already exists
    if (dto.username && dto.username !== user.username) {
      const existingUser = await this.userRepository.findByUsername(dto.username);
      if (existingUser) {
        throw new Error('Username already in use');
      }
      user.updateUsername(dto.username);
    }

    // Update role if provided
    if (dto.role && dto.role !== user.role) {
      if (!Object.values(UserRole).includes(dto.role)) {
        throw new Error(`Invalid role: ${dto.role}`);
      }
      user.updateRole(dto.role);
    }

    // Update active status if provided
    if (dto.isActive !== undefined) {
      if (dto.isActive) {
        user.activate();
      } else {
        user.deactivate();
      }
    }

    // Save updated user
    const updatedUser = await this.userRepository.update(user);

    return {
      id: updatedUser.id!,
      username: updatedUser.username,
      email: updatedUser.email,
      role: updatedUser.role,
      rating: updatedUser.rating,
      gamesPlayed: updatedUser.gamesPlayed,
      gamesWon: updatedUser.gamesWon,
      gamesLost: updatedUser.gamesLost,
      gamesDrawn: updatedUser.gamesDrawn,
      isActive: updatedUser.isActive,
      isEmailVerified: updatedUser.isEmailVerified,
      lastLoginAt: updatedUser.lastLoginAt,
      createdAt: updatedUser.createdAt,
      updatedAt: updatedUser.updatedAt,
    };
  }
}
