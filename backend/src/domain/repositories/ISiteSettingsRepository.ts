import { SiteSettings } from '../entities/SiteSettings.entity';

export interface ISiteSettingsRepository {
  create(settings: SiteSettings): Promise<SiteSettings>;
  findFirst(): Promise<SiteSettings | null>;
  update(settings: SiteSettings): Promise<SiteSettings>;
  getOrCreateDefault(): Promise<SiteSettings>;
}
