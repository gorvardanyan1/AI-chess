import { User, UserRole } from '../../../domain/entities/User.entity';
import { IUserRepository } from '../../../domain/repositories/IUserRepository';
import { ISiteSettingsRepository } from '../../../domain/repositories/ISiteSettingsRepository';
import { IBlockedEmailRepository } from '../../../domain/repositories/IBlockedEmailRepository';
import { PasswordService } from '../../services/password.service';
import { JwtService } from '../../services/jwt.service';
import { RegisterDTO, AuthResponseDTO } from '../../dto/auth.dto';

export class RegisterUserUseCase {
  constructor(
    private userRepository: IUserRepository,
    private settingsRepository: ISiteSettingsRepository,
    private blockedEmailRepository: IBlockedEmailRepository
  ) {}

  async execute(dto: RegisterDTO): Promise<AuthResponseDTO> {
    // Reject new sign-ups while registration is disabled site-wide
    const settings = await this.settingsRepository.getOrCreateDefault();
    if (!settings.allowRegistration) {
      throw new Error('Registration is currently disabled');
    }

    // Addresses an admin has blocked can never register again. The message is
    // deliberately the same one used for an address that is already taken, so
    // the endpoint doesn't confirm to an outsider that a block exists.
    if (await this.blockedEmailRepository.isBlocked(dto.email)) {
      throw new Error('This email address cannot be used to register');
    }

    // Validate password strength
    const passwordValidation = PasswordService.validate(dto.password);
    if (!passwordValidation.valid) {
      throw new Error(passwordValidation.errors.join(', '));
    }

    // Check if user already exists
    const existingUser = await this.userRepository.exists(dto.email, dto.username);
    if (existingUser) {
      throw new Error('User with this email or username already exists');
    }

    // Hash password
    const hashedPassword = await PasswordService.hash(dto.password);

    // Create user entity
    const user = User.create({
      username: dto.username,
      email: dto.email,
      password: hashedPassword,
      role: UserRole.USER,
      rating: 1200,
      gamesPlayed: 0,
      gamesWon: 0,
      gamesLost: 0,
      gamesDrawn: 0,
      isActive: true,
      isEmailVerified: false,
      tokenVersion: 0,
    });

    // Save user
    const savedUser = await this.userRepository.create(user);

    // Generate tokens
    const payload = {
      userId: savedUser.id!,
      email: savedUser.email,
      role: savedUser.role,
      tokenVersion: savedUser.tokenVersion,
    };

    const accessToken = JwtService.generateAccessToken(payload);
    const refreshToken = JwtService.generateRefreshToken(payload);

    return {
      user: {
        id: savedUser.id!,
        username: savedUser.username,
        email: savedUser.email,
        role: savedUser.role,
        rating: savedUser.rating,
        isActive: savedUser.isActive,
        isEmailVerified: savedUser.isEmailVerified,
      },
      accessToken,
      refreshToken,
    };
  }
}
