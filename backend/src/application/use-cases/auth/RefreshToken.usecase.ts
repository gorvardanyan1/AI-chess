import { IUserRepository } from '../../../domain/repositories/IUserRepository';
import { JwtService } from '../../services/jwt.service';
import { RefreshTokenDTO } from '../../dto/auth.dto';

export class RefreshTokenUseCase {
  constructor(private userRepository: IUserRepository) {}

  async execute(dto: RefreshTokenDTO): Promise<{ accessToken: string; refreshToken: string }> {
    // Verify refresh token
    const payload = JwtService.verifyRefreshToken(dto.refreshToken);

    // Check if user still exists and is active
    const user = await this.userRepository.findById(payload.userId);
    if (!user || !user.isActive) {
      throw new Error('User not found or inactive');
    }

    // A revoked refresh token must not be able to mint fresh access tokens —
    // otherwise a password change would only postpone the attacker's access.
    if ((payload.tokenVersion ?? 0) !== user.tokenVersion) {
      throw new Error('Session has been revoked, please sign in again');
    }

    // Generate new tokens
    const newPayload = {
      userId: user.id!,
      email: user.email,
      role: user.role,
      tokenVersion: user.tokenVersion,
    };

    const accessToken = JwtService.generateAccessToken(newPayload);
    const refreshToken = JwtService.generateRefreshToken(newPayload);

    return {
      accessToken,
      refreshToken,
    };
  }
}
