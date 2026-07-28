import { Request, Response, NextFunction } from 'express';
import { SiteSettingsRepository } from '../../database/repositories/SiteSettingsRepository';
import { UserRole } from '../../../domain/entities/User.entity';

const settingsRepository = new SiteSettingsRepository();

/**
 * Blocks non-admin traffic while maintenance mode is on. Must run after
 * `authenticate` when present so `req.user` is available, but is safe to use
 * on routes without it too (unauthenticated users are simply blocked).
 */
export const maintenanceGate = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const settings = await settingsRepository.getOrCreateDefault();
    if (!settings.maintenanceMode || req.user?.role === UserRole.ADMIN) {
      next();
      return;
    }

    res.status(503).json({
      success: false,
      message: 'The site is currently undergoing maintenance. Please try again later.',
    });
  } catch (error) {
    // If settings can't be read, fail open rather than locking everyone out.
    next();
  }
};
