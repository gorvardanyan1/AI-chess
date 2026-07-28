import { IUserRepository } from '../../../domain/repositories/IUserRepository';
import { PasswordService } from '../../services/password.service';
import { ChangePasswordDTO } from '../../dto/auth.dto';

export class ChangePasswordUseCase {
  constructor(private userRepository: IUserRepository) {}

  async execute(userId: string, dto: ChangePasswordDTO): Promise<void> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    const isOldPasswordValid = await PasswordService.compare(dto.oldPassword, user.password);
    if (!isOldPasswordValid) {
      throw new Error('Current password is incorrect');
    }

    const passwordValidation = PasswordService.validate(dto.newPassword);
    if (!passwordValidation.valid) {
      throw new Error(passwordValidation.errors.join(', '));
    }

    const hashedPassword = await PasswordService.hash(dto.newPassword);
    user.updatePassword(hashedPassword);

    await this.userRepository.update(user);
  }
}
