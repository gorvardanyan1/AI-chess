export enum UserRole {
  USER = 'user',
  ADMIN = 'admin',
  MANAGER = 'manager',
}

export interface UserProps {
  id?: string;
  username: string;
  email: string;
  password: string;
  role: UserRole;
  rating: number;
  gamesPlayed: number;
  gamesWon: number;
  gamesLost: number;
  gamesDrawn: number;
  isActive: boolean;
  isEmailVerified: boolean;
  /** Incremented to invalidate every token issued before the change (password
   * change, forced sign-out). Tokens carry the version they were minted with
   * and are rejected once it falls behind. */
  tokenVersion: number;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export class User {
  private props: UserProps;

  private constructor(props: UserProps) {
    this.props = props;
  }

  static create(props: Omit<UserProps, 'id' | 'createdAt' | 'updatedAt'>): User {
    return new User({
      ...props,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }

  static fromPersistence(props: UserProps): User {
    return new User(props);
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get username(): string {
    return this.props.username;
  }

  get email(): string {
    return this.props.email;
  }

  get password(): string {
    return this.props.password;
  }

  get role(): UserRole {
    return this.props.role;
  }

  get rating(): number {
    return this.props.rating;
  }

  get gamesPlayed(): number {
    return this.props.gamesPlayed;
  }

  get gamesWon(): number {
    return this.props.gamesWon;
  }

  get gamesLost(): number {
    return this.props.gamesLost;
  }

  get gamesDrawn(): number {
    return this.props.gamesDrawn;
  }

  get isActive(): boolean {
    return this.props.isActive;
  }

  get isEmailVerified(): boolean {
    return this.props.isEmailVerified;
  }

  get tokenVersion(): number {
    return this.props.tokenVersion;
  }

  get lastLoginAt(): Date | undefined {
    return this.props.lastLoginAt;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  get updatedAt(): Date {
    return this.props.updatedAt;
  }

  isAdmin(): boolean {
    return this.props.role === UserRole.ADMIN;
  }

  isManager(): boolean {
    return this.props.role === UserRole.MANAGER;
  }

  hasAdminAccess(): boolean {
    return this.isAdmin() || this.isManager();
  }

  /** Changing the password also revokes every existing session: if the account
   * was compromised, the attacker's tokens must stop working the moment the
   * real owner resets it. */
  updatePassword(newPassword: string): void {
    this.props.password = newPassword;
    this.props.tokenVersion += 1;
    this.props.updatedAt = new Date();
  }

  /** Revokes all outstanding tokens without touching credentials. */
  revokeSessions(): void {
    this.props.tokenVersion += 1;
    this.props.updatedAt = new Date();
  }

  updateUsername(newUsername: string): void {
    this.props.username = newUsername;
    this.props.updatedAt = new Date();
  }

  updateEmail(newEmail: string): void {
    this.props.email = newEmail;
    this.props.isEmailVerified = false;
    this.props.updatedAt = new Date();
  }

  updateRole(newRole: UserRole): void {
    this.props.role = newRole;
    this.props.updatedAt = new Date();
  }

  updateRating(newRating: number): void {
    this.props.rating = newRating;
    this.props.updatedAt = new Date();
  }

  recordGameResult(result: 'win' | 'loss' | 'draw'): void {
    this.props.gamesPlayed += 1;
    if (result === 'win') {
      this.props.gamesWon += 1;
    } else if (result === 'loss') {
      this.props.gamesLost += 1;
    } else {
      this.props.gamesDrawn += 1;
    }
    this.props.updatedAt = new Date();
  }

  deactivate(): void {
    this.props.isActive = false;
    this.props.updatedAt = new Date();
  }

  activate(): void {
    this.props.isActive = true;
    this.props.updatedAt = new Date();
  }

  verifyEmail(): void {
    this.props.isEmailVerified = true;
    this.props.updatedAt = new Date();
  }

  updateLastLogin(): void {
    this.props.lastLoginAt = new Date();
    this.props.updatedAt = new Date();
  }

  toJSON(): Omit<UserProps, 'password'> {
    const { password, ...rest } = this.props;
    return rest;
  }
}
