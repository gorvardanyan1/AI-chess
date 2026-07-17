export interface SiteSettingsProps {
  id?: string;
  siteName: string;
  siteDescription: string;
  maintenanceMode: boolean;
  allowRegistration: boolean;
  requireEmailVerification: boolean;
  maxConcurrentGames: number;
  defaultTimeControl: {
    initial: number; // seconds
    increment: number; // seconds
  };
  aiDifficulty: {
    min: number;
    max: number;
    default: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

export class SiteSettings {
  private props: SiteSettingsProps;

  private constructor(props: SiteSettingsProps) {
    this.props = props;
  }

  static create(props: Omit<SiteSettingsProps, 'id' | 'createdAt' | 'updatedAt'>): SiteSettings {
    return new SiteSettings({
      ...props,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }

  static fromPersistence(props: SiteSettingsProps): SiteSettings {
    return new SiteSettings(props);
  }

  static createDefault(): SiteSettings {
    return new SiteSettings({
      siteName: 'AI Chess',
      siteDescription: 'Play chess against AI and other players',
      maintenanceMode: false,
      allowRegistration: true,
      requireEmailVerification: false,
      maxConcurrentGames: 5,
      defaultTimeControl: {
        initial: 600, // 10 minutes
        increment: 5, // 5 seconds
      },
      aiDifficulty: {
        min: 1,
        max: 10,
        default: 5,
      },
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get siteName(): string {
    return this.props.siteName;
  }

  get siteDescription(): string {
    return this.props.siteDescription;
  }

  get maintenanceMode(): boolean {
    return this.props.maintenanceMode;
  }

  get allowRegistration(): boolean {
    return this.props.allowRegistration;
  }

  get requireEmailVerification(): boolean {
    return this.props.requireEmailVerification;
  }

  get maxConcurrentGames(): number {
    return this.props.maxConcurrentGames;
  }

  get defaultTimeControl(): { initial: number; increment: number } {
    return this.props.defaultTimeControl;
  }

  get aiDifficulty(): { min: number; max: number; default: number } {
    return this.props.aiDifficulty;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  get updatedAt(): Date {
    return this.props.updatedAt;
  }

  updateSiteName(name: string): void {
    this.props.siteName = name;
    this.props.updatedAt = new Date();
  }

  updateSiteDescription(description: string): void {
    this.props.siteDescription = description;
    this.props.updatedAt = new Date();
  }

  toggleMaintenanceMode(): void {
    this.props.maintenanceMode = !this.props.maintenanceMode;
    this.props.updatedAt = new Date();
  }

  toggleAllowRegistration(): void {
    this.props.allowRegistration = !this.props.allowRegistration;
    this.props.updatedAt = new Date();
  }

  toggleEmailVerification(): void {
    this.props.requireEmailVerification = !this.props.requireEmailVerification;
    this.props.updatedAt = new Date();
  }

  updateMaxConcurrentGames(max: number): void {
    if (max < 1) {
      throw new Error('Max concurrent games must be at least 1');
    }
    this.props.maxConcurrentGames = max;
    this.props.updatedAt = new Date();
  }

  updateDefaultTimeControl(initial: number, increment: number): void {
    if (initial < 0 || increment < 0) {
      throw new Error('Time control values must be non-negative');
    }
    this.props.defaultTimeControl = { initial, increment };
    this.props.updatedAt = new Date();
  }

  updateAIDifficulty(min: number, max: number, defaultLevel: number): void {
    if (min < 1 || max < min || defaultLevel < min || defaultLevel > max) {
      throw new Error('Invalid AI difficulty settings');
    }
    this.props.aiDifficulty = { min, max, default: defaultLevel };
    this.props.updatedAt = new Date();
  }

  toJSON(): SiteSettingsProps {
    return { ...this.props };
  }
}
