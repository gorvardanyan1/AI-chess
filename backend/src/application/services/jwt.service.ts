import jwt, { SignOptions } from 'jsonwebtoken';
import { config } from '../../config/env';
import { UserRole } from '../../domain/entities/User.entity';

export interface JwtPayload {
  userId: string;
  email: string;
  role: UserRole;
  /** Session generation this token belongs to. Compared against the user's
   * current tokenVersion so a password change or forced sign-out invalidates
   * tokens that are still within their expiry window. Absent in tokens minted
   * before this field existed, which read back as 0. */
  tokenVersion?: number;
}

export class JwtService {
  static generateAccessToken(payload: JwtPayload): string {
    return jwt.sign(payload, config.jwt.secret, {
      expiresIn: config.jwt.expiresIn,
    } as SignOptions);
  }

  static generateRefreshToken(payload: JwtPayload): string {
    return jwt.sign(payload, config.jwt.refreshSecret, {
      expiresIn: config.jwt.refreshExpiresIn,
    } as SignOptions);
  }

  static verifyAccessToken(token: string): JwtPayload {
    try {
      return jwt.verify(token, config.jwt.secret) as JwtPayload;
    } catch (error) {
      throw new Error('Invalid or expired access token');
    }
  }

  static verifyRefreshToken(token: string): JwtPayload {
    try {
      return jwt.verify(token, config.jwt.refreshSecret) as JwtPayload;
    } catch (error) {
      throw new Error('Invalid or expired refresh token');
    }
  }

  static decodeToken(token: string): JwtPayload | null {
    try {
      return jwt.decode(token) as JwtPayload;
    } catch (error) {
      return null;
    }
  }
}
