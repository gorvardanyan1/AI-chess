import { Request, Response } from 'express';
import { GetAllUsersUseCase } from '../../../application/use-cases/user/GetAllUsers.usecase';
import { GetUserByIdUseCase } from '../../../application/use-cases/user/GetUserById.usecase';
import { UpdateUserUseCase } from '../../../application/use-cases/user/UpdateUser.usecase';
import { DeleteUserUseCase } from '../../../application/use-cases/user/DeleteUser.usecase';
import { GetDashboardStatsUseCase } from '../../../application/use-cases/user/GetDashboardStats.usecase';
import { UserRepository } from '../../database/repositories/UserRepository';
import { GameRepository } from '../../database/repositories/GameRepository';
import { BlockedEmailRepository } from '../../database/repositories/BlockedEmailRepository';

const userRepository = new UserRepository();
const gameRepository = new GameRepository();
const blockedEmailRepository = new BlockedEmailRepository();

export class UsersController {
  static async getDashboardStats(_req: Request, res: Response): Promise<void> {
    try {
      const useCase = new GetDashboardStatsUseCase(userRepository, gameRepository);
      const result = await useCase.execute();

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to fetch dashboard stats',
      });
    }
  }

  static async getAll(req: Request, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;

      const useCase = new GetAllUsersUseCase(userRepository);
      const result = await useCase.execute(page, limit);

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to fetch users',
      });
    }
  }

  static async getById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const useCase = new GetUserByIdUseCase(userRepository);
      const result = await useCase.execute(id);

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      res.status(404).json({
        success: false,
        message: error instanceof Error ? error.message : 'User not found',
      });
    }
  }

  static async update(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const updateData = req.body;

      const useCase = new UpdateUserUseCase(userRepository, blockedEmailRepository);
      const result = await useCase.execute(id, updateData);

      res.status(200).json({
        success: true,
        message: 'User updated successfully',
        data: result,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to update user',
      });
    }
  }

  static async delete(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      // Prevent admin from deleting themselves
      if (req.user?.userId === id) {
        res.status(400).json({
          success: false,
          message: 'You cannot delete your own account',
        });
        return;
      }

      const useCase = new DeleteUserUseCase(userRepository);
      await useCase.execute(id);

      res.status(200).json({
        success: true,
        message: 'User deleted successfully',
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to delete user',
      });
    }
  }
}
