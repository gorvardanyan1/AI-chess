export interface UpdateSiteSettingsDTO {
  siteName?: string;
  siteDescription?: string;
  maintenanceMode?: boolean;
  allowRegistration?: boolean;
  requireEmailVerification?: boolean;
  maxConcurrentGames?: number;
  defaultTimeControl?: {
    initial: number;
    increment: number;
  };
  aiDifficulty?: {
    min: number;
    max: number;
    default: number;
  };
}

export interface SiteSettingsResponseDTO {
  id: string;
  siteName: string;
  siteDescription: string;
  maintenanceMode: boolean;
  allowRegistration: boolean;
  requireEmailVerification: boolean;
  maxConcurrentGames: number;
  defaultTimeControl: {
    initial: number;
    increment: number;
  };
  aiDifficulty: {
    min: number;
    max: number;
    default: number;
  };
  createdAt: Date;
  updatedAt: Date;
}
