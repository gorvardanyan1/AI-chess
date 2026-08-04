import { IUserRepository } from '../../../domain/repositories/IUserRepository';
import { IBlockedEmailRepository } from '../../../domain/repositories/IBlockedEmailRepository';
import { PasswordService } from '../../services/password.service';
import { JwtService } from '../../services/jwt.service';
import { LoginDTO, AuthResponseDTO } from '../../dto/auth.dto';

export class LoginUserUseCase {
  constructor(
    private userRepository: IUserRepository,
    private blockedEmailRepository: IBlockedEmailRepository
  ) {}

  async execute(dto: LoginDTO): Promise<AuthResponseDTO> {
    // A blocked address is barred from signing in too — otherwise blocking an
    // existing user's email would only stop them creating a second account.
    if (await this.blockedEmailRepository.isBlocked(dto.email)) {
      throw new Error('This account has been suspended. Please contact support.');
    }

    // Find user by email
    const user = await this.userRepository.findByEmail(dto.email);
    if (!user) {
      throw new Error('Invalid email or password');
    }

    // Check if user is active
    if (!user.isActive) {
      throw new Error('Your account has been deactivated. Please contact support.');
    }

    // Verify password
    const isPasswordValid = await PasswordService.compare(dto.password, user.password);
    if (!isPasswordValid) {
      throw new Error('Invalid email or password');
    }

    // Update last login
    user.updateLastLogin();
    await this.userRepository.update(user);

    // Generate tokens
    const payload = {
      userId: user.id!,
      email: user.email,
      role: user.role,
      tokenVersion: user.tokenVersion,
    };

    const accessToken = JwtService.generateAccessToken(payload);
    const refreshToken = JwtService.generateRefreshToken(payload);

    return {
      user: {
        id: user.id!,
        username: user.username,
        email: user.email,
        role: user.role,
        rating: user.rating,
        isActive: user.isActive,
        isEmailVerified: user.isEmailVerified,
      },
      accessToken,
      refreshToken,
    };
  }
}
