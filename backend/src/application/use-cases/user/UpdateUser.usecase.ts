import { IUserRepository } from '../../../domain/repositories/IUserRepository';
import { IBlockedEmailRepository } from '../../../domain/repositories/IBlockedEmailRepository';
import { UpdateUserDTO, UserResponseDTO } from '../../dto/user.dto';
import { UserRole } from '../../../domain/entities/User.entity';
import { invalidateSessionCache } from '../../services/sessionVerifier.service';

export class UpdateUserUseCase {
  constructor(
    private userRepository: IUserRepository,
    private blockedEmailRepository: IBlockedEmailRepository
  ) {}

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
      // Reassigning an account onto a blocked address would sidestep the block.
      if (await this.blockedEmailRepository.isBlocked(dto.email)) {
        throw new Error('This email address is blocked');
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
        // Deactivating only stops *future* checks from passing; bumping the
        // token version also kills the refresh token, so a banned user cannot
        // mint a fresh session from the one they already hold.
        user.revokeSessions();
      }
    }

    // Save updated user
    const updatedUser = await this.userRepository.update(user);

    // A ban or demotion must bite now, not when the verifier's cache expires.
    invalidateSessionCache(userId);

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
