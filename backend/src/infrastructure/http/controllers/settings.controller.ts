import { Request, Response } from 'express';
import { GetSiteSettingsUseCase } from '../../../application/use-cases/settings/GetSiteSettings.usecase';
import { UpdateSiteSettingsUseCase } from '../../../application/use-cases/settings/UpdateSiteSettings.usecase';
import { SiteSettingsRepository } from '../../database/repositories/SiteSettingsRepository';

const settingsRepository = new SiteSettingsRepository();

export class SettingsController {
  static async get(_req: Request, res: Response): Promise<void> {
    try {
      const useCase = new GetSiteSettingsUseCase(settingsRepository);
      const result = await useCase.execute();

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to fetch settings',
      });
    }
  }

  static async update(req: Request, res: Response): Promise<void> {
    try {
      const updateData = req.body;

      const useCase = new UpdateSiteSettingsUseCase(settingsRepository);
      const result = await useCase.execute(updateData);

      res.status(200).json({
        success: true,
        message: 'Settings updated successfully',
        data: result,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to update settings',
      });
    }
  }
}
