import { Request, Response } from 'express';
import { RegisterUserUseCase } from '../../../application/use-cases/auth/RegisterUser.usecase';
import { LoginUserUseCase } from '../../../application/use-cases/auth/LoginUser.usecase';
import { RefreshTokenUseCase } from '../../../application/use-cases/auth/RefreshToken.usecase';
import { ChangePasswordUseCase } from '../../../application/use-cases/auth/ChangePassword.usecase';
import { UpdateProfileUseCase } from '../../../application/use-cases/auth/UpdateProfile.usecase';
import { UserRepository } from '../../database/repositories/UserRepository';
import { SiteSettingsRepository } from '../../database/repositories/SiteSettingsRepository';
import { BlockedEmailRepository } from '../../database/repositories/BlockedEmailRepository';

const userRepository = new UserRepository();
const settingsRepository = new SiteSettingsRepository();
const blockedEmailRepository = new BlockedEmailRepository();

export class AuthController {
  static async register(req: Request, res: Response): Promise<void> {
    try {
      const { username, email, password } = req.body;

      if (!username || !email || !password) {
        res.status(400).json({
          success: false,
          message: 'Username, email, and password are required',
        });
        return;
      }

      const useCase = new RegisterUserUseCase(userRepository, settingsRepository, blockedEmailRepository);
      const result = await useCase.execute({ username, email, password });

      res.status(201).json({
        success: true,
        message: 'User registered successfully',
        data: result,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'Registration failed',
      });
    }
  }

  static async login(req: Request, res: Response): Promise<void> {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        res.status(400).json({
          success: false,
          message: 'Email and password are required',
        });
        return;
      }

      const useCase = new LoginUserUseCase(userRepository, blockedEmailRepository);
      const result = await useCase.execute({ email, password });

      res.status(200).json({
        success: true,
        message: 'Login successful',
        data: result,
      });
    } catch (error) {
      res.status(401).json({
        success: false,
        message: error instanceof Error ? error.message : 'Login failed',
      });
    }
  }

  static async refreshToken(req: Request, res: Response): Promise<void> {
    try {
      const { refreshToken } = req.body;

      if (!refreshToken) {
        res.status(400).json({
          success: false,
          message: 'Refresh token is required',
        });
        return;
      }

      const useCase = new RefreshTokenUseCase(userRepository);
      const result = await useCase.execute({ refreshToken });

      res.status(200).json({
        success: true,
        message: 'Token refreshed successfully',
        data: result,
      });
    } catch (error) {
      res.status(401).json({
        success: false,
        message: error instanceof Error ? error.message : 'Token refresh failed',
      });
    }
  }

  static async changePassword(req: Request, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          message: 'Not authenticated',
        });
        return;
      }

      const { oldPassword, newPassword } = req.body;

      if (!oldPassword || !newPassword) {
        res.status(400).json({
          success: false,
          message: 'Current password and new password are required',
        });
        return;
      }

      const useCase = new ChangePasswordUseCase(userRepository);
      await useCase.execute(req.user.userId, { oldPassword, newPassword });

      res.status(200).json({
        success: true,
        message: 'Password changed successfully',
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to change password',
      });
    }
  }

  static async updateProfile(req: Request, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          message: 'Not authenticated',
        });
        return;
      }

      const { username } = req.body;

      const useCase = new UpdateProfileUseCase(userRepository);
      const user = await useCase.execute(req.user.userId, { username });

      res.status(200).json({
        success: true,
        message: 'Profile updated successfully',
        data: user.toJSON(),
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to update profile',
      });
    }
  }

  static async getProfile(req: Request, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          message: 'Not authenticated',
        });
        return;
      }

      const user = await userRepository.findById(req.user.userId);
      if (!user) {
        res.status(404).json({
          success: false,
          message: 'User not found',
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: user.toJSON(),
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to fetch profile',
      });
    }
  }
}
