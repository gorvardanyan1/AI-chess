import { BlockedEmail, normalizeEmail } from '../../../domain/entities/BlockedEmail.entity';
import { IBlockedEmailRepository } from '../../../domain/repositories/IBlockedEmailRepository';
import { IUserRepository } from '../../../domain/repositories/IUserRepository';
import { UserRole } from '../../../domain/entities/User.entity';
import { BlockEmailDTO, BlockedEmailResponseDTO } from '../../dto/blockedEmail.dto';

export class BlockEmailUseCase {
  constructor(
    private blockedEmailRepository: IBlockedEmailRepository,
    private userRepository: IUserRepository
  ) {}

  async execute(dto: BlockEmailDTO, actingAdminId: string): Promise<BlockedEmailResponseDTO> {
    const email = normalizeEmail(dto.email);

    const existingBlock = await this.blockedEmailRepository.findByEmail(email);
    if (existingBlock) {
      throw new Error('This email is already blocked');
    }

    const existingUser = await this.userRepository.findByEmail(email);

    // An admin must not lock themselves out, and admins shouldn't be able to
    // block each other's accounts out from under them.
    if (existingUser) {
      if (existingUser.id === actingAdminId) {
        throw new Error('You cannot block your own email address');
      }
      if (existingUser.role === UserRole.ADMIN) {
        throw new Error('You cannot block another administrator. Change their role first.');
      }
    }

    const blocked = await this.blockedEmailRepository.create(
      BlockedEmail.create({ email, reason: dto.reason, blockedBy: actingAdminId })
    );

    // Blocking only gates future registrations; an existing account keeps
    // working unless we also deactivate it.
    if (existingUser && dto.deactivateExistingUser) {
      existingUser.deactivate();
      await this.userRepository.update(existingUser);
    }

    return {
      id: blocked.id!,
      email: blocked.email,
      reason: blocked.reason,
      blockedBy: blocked.blockedBy,
      createdAt: blocked.createdAt,
    };
  }
}
