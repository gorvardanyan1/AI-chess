import { ISiteSettingsRepository } from '../../../domain/repositories/ISiteSettingsRepository';
import { UpdateSiteSettingsDTO, SiteSettingsResponseDTO } from '../../dto/settings.dto';

export class UpdateSiteSettingsUseCase {
  constructor(private settingsRepository: ISiteSettingsRepository) {}

  async execute(dto: UpdateSiteSettingsDTO): Promise<SiteSettingsResponseDTO> {
    const settings = await this.settingsRepository.getOrCreateDefault();

    // Update site name
    if (dto.siteName !== undefined) {
      settings.updateSiteName(dto.siteName);
    }

    // Update site description
    if (dto.siteDescription !== undefined) {
      settings.updateSiteDescription(dto.siteDescription);
    }

    // Update maintenance mode
    if (dto.maintenanceMode !== undefined && dto.maintenanceMode !== settings.maintenanceMode) {
      settings.toggleMaintenanceMode();
    }

    // Update allow registration
    if (dto.allowRegistration !== undefined && dto.allowRegistration !== settings.allowRegistration) {
      settings.toggleAllowRegistration();
    }

    // Update email verification requirement
    if (dto.requireEmailVerification !== undefined && dto.requireEmailVerification !== settings.requireEmailVerification) {
      settings.toggleEmailVerification();
    }

    // Update max concurrent games
    if (dto.maxConcurrentGames !== undefined) {
      settings.updateMaxConcurrentGames(dto.maxConcurrentGames);
    }

    // Update default time control
    if (dto.defaultTimeControl !== undefined) {
      settings.updateDefaultTimeControl(
        dto.defaultTimeControl.initial,
        dto.defaultTimeControl.increment
      );
    }

    // Update AI difficulty
    if (dto.aiDifficulty !== undefined) {
      settings.updateAIDifficulty(
        dto.aiDifficulty.min,
        dto.aiDifficulty.max,
        dto.aiDifficulty.default
      );
    }

    // Save updated settings
    const updatedSettings = await this.settingsRepository.update(settings);

    return {
      id: updatedSettings.id!,
      siteName: updatedSettings.siteName,
      siteDescription: updatedSettings.siteDescription,
      maintenanceMode: updatedSettings.maintenanceMode,
      allowRegistration: updatedSettings.allowRegistration,
      requireEmailVerification: updatedSettings.requireEmailVerification,
      maxConcurrentGames: updatedSettings.maxConcurrentGames,
      defaultTimeControl: updatedSettings.defaultTimeControl,
      aiDifficulty: updatedSettings.aiDifficulty,
      createdAt: updatedSettings.createdAt,
      updatedAt: updatedSettings.updatedAt,
    };
  }
}
