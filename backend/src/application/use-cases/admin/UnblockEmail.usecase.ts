import { IBlockedEmailRepository } from '../../../domain/repositories/IBlockedEmailRepository';

export class UnblockEmailUseCase {
  constructor(private blockedEmailRepository: IBlockedEmailRepository) {}

  async execute(id: string): Promise<void> {
    const deleted = await this.blockedEmailRepository.delete(id);
    if (!deleted) {
      throw new Error('Blocked email not found');
    }
  }
}
