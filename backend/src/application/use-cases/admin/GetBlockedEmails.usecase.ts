import { IBlockedEmailRepository } from '../../../domain/repositories/IBlockedEmailRepository';
import { BlockedEmailListResponseDTO } from '../../dto/blockedEmail.dto';

export class GetBlockedEmailsUseCase {
  constructor(private blockedEmailRepository: IBlockedEmailRepository) {}

  async execute(page: number = 1, limit: number = 10): Promise<BlockedEmailListResponseDTO> {
    if (page < 1) page = 1;
    if (limit < 1 || limit > 100) limit = 10;

    const result = await this.blockedEmailRepository.findAll(page, limit);

    return {
      blocked: result.blocked.map((b) => ({
        id: b.id!,
        email: b.email,
        reason: b.reason,
        blockedBy: b.blockedBy,
        createdAt: b.createdAt,
      })),
      total: result.total,
      page,
      limit,
      totalPages: Math.ceil(result.total / limit),
    };
  }
}
