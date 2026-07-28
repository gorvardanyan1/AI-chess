import { SiteSettings } from '../../../domain/entities/SiteSettings.entity';
import { ISiteSettingsRepository } from '../../../domain/repositories/ISiteSettingsRepository';
import { SiteSettings as SiteSettingsModel, ISiteSettings } from '../../../models/SiteSettings.model';

export class SiteSettingsRepository implements ISiteSettingsRepository {
  private toDomain(model: ISiteSettings): SiteSettings {
    return SiteSettings.fromPersistence({
      id: model._id.toString(),
      siteName: model.siteName,
      siteDescription: model.siteDescription,
      maintenanceMode: model.maintenanceMode,
      allowRegistration: model.allowRegistration,
      requireEmailVerification: model.requireEmailVerification,
      maxConcurrentGames: model.maxConcurrentGames,
      defaultTimeControl: model.defaultTimeControl,
      aiDifficulty: model.aiDifficulty,
      createdAt: model.createdAt,
      updatedAt: model.updatedAt,
    });
  }

  async create(settings: SiteSettings): Promise<SiteSettings> {
    const model = new SiteSettingsModel({
      siteName: settings.siteName,
      siteDescription: settings.siteDescription,
      maintenanceMode: settings.maintenanceMode,
      allowRegistration: settings.allowRegistration,
      requireEmailVerification: settings.requireEmailVerification,
      maxConcurrentGames: settings.maxConcurrentGames,
      defaultTimeControl: settings.defaultTimeControl,
      aiDifficulty: settings.aiDifficulty,
    });

    const savedModel = await model.save();
    return this.toDomain(savedModel);
  }

  async findFirst(): Promise<SiteSettings | null> {
    const model = await SiteSettingsModel.findOne();
    return model ? this.toDomain(model) : null;
  }

  async update(settings: SiteSettings): Promise<SiteSettings> {
    const model = await SiteSettingsModel.findByIdAndUpdate(
      settings.id,
      {
        siteName: settings.siteName,
        siteDescription: settings.siteDescription,
        maintenanceMode: settings.maintenanceMode,
        allowRegistration: settings.allowRegistration,
        requireEmailVerification: settings.requireEmailVerification,
        maxConcurrentGames: settings.maxConcurrentGames,
        defaultTimeControl: settings.defaultTimeControl,
        aiDifficulty: settings.aiDifficulty,
      },
      { returnDocument: 'after' }
    );

    if (!model) {
      throw new Error('Settings not found');
    }

    return this.toDomain(model);
  }

  async getOrCreateDefault(): Promise<SiteSettings> {
    const existing = await this.findFirst();
    if (existing) {
      return existing;
    }

    const defaultSettings = SiteSettings.createDefault();
    return await this.create(defaultSettings);
  }
}
