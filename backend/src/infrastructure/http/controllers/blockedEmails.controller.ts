import { Request, Response } from 'express';
import { BlockEmailUseCase } from '../../../application/use-cases/admin/BlockEmail.usecase';
import { UnblockEmailUseCase } from '../../../application/use-cases/admin/UnblockEmail.usecase';
import { GetBlockedEmailsUseCase } from '../../../application/use-cases/admin/GetBlockedEmails.usecase';
import { BlockedEmailRepository } from '../../database/repositories/BlockedEmailRepository';
import { UserRepository } from '../../database/repositories/UserRepository';

const blockedEmailRepository = new BlockedEmailRepository();
const userRepository = new UserRepository();

export class BlockedEmailsController {
  static async getAll(req: Request, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;

      const useCase = new GetBlockedEmailsUseCase(blockedEmailRepository);
      const result = await useCase.execute(page, limit);

      res.status(200).json({ success: true, data: result });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to fetch blocked emails',
      });
    }
  }

  static async block(req: Request, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, message: 'Not authenticated' });
        return;
      }

      const { email, reason, deactivateExistingUser } = req.body;

      const useCase = new BlockEmailUseCase(blockedEmailRepository, userRepository);
      const result = await useCase.execute({ email, reason, deactivateExistingUser }, req.user.userId);

      res.status(201).json({
        success: true,
        message: 'Email blocked successfully',
        data: result,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to block email',
      });
    }
  }

  static async unblock(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const useCase = new UnblockEmailUseCase(blockedEmailRepository);
      await useCase.execute(id);

      res.status(200).json({
        success: true,
        message: 'Email unblocked successfully',
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to unblock email',
      });
    }
  }
}
