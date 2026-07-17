import { ISiteSettingsRepository } from '../../../domain/repositories/ISiteSettingsRepository';
import { SiteSettingsResponseDTO } from '../../dto/settings.dto';

export class GetSiteSettingsUseCase {
  constructor(private settingsRepository: ISiteSettingsRepository) {}

  async execute(): Promise<SiteSettingsResponseDTO> {
    const settings = await this.settingsRepository.getOrCreateDefault();

    return {
      id: settings.id!,
      siteName: settings.siteName,
      siteDescription: settings.siteDescription,
      maintenanceMode: settings.maintenanceMode,
      allowRegistration: settings.allowRegistration,
      requireEmailVerification: settings.requireEmailVerification,
      maxConcurrentGames: settings.maxConcurrentGames,
      defaultTimeControl: settings.defaultTimeControl,
      aiDifficulty: settings.aiDifficulty,
      createdAt: settings.createdAt,
      updatedAt: settings.updatedAt,
    };
  }
}
