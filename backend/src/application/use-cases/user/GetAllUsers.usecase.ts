import { IUserRepository } from '../../../domain/repositories/IUserRepository';
import { UserListResponseDTO, UserResponseDTO } from '../../dto/user.dto';

export class GetAllUsersUseCase {
  constructor(private userRepository: IUserRepository) {}

  async execute(page: number = 1, limit: number = 10): Promise<UserListResponseDTO> {
    if (page < 1) page = 1;
    if (limit < 1 || limit > 100) limit = 10;

    const result = await this.userRepository.findAll(page, limit);

    const users: UserResponseDTO[] = result.users.map((user) => ({
      id: user.id!,
      username: user.username,
      email: user.email,
      role: user.role,
      rating: user.rating,
      gamesPlayed: user.gamesPlayed,
      gamesWon: user.gamesWon,
      gamesLost: user.gamesLost,
      gamesDrawn: user.gamesDrawn,
      isActive: user.isActive,
      isEmailVerified: user.isEmailVerified,
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    }));

    return {
      users,
      total: result.total,
      page,
      limit,
      totalPages: Math.ceil(result.total / limit),
    };
  }
}
