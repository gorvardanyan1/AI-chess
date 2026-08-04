import { Request, Response, NextFunction } from 'express';
import { JwtPayload } from '../../../application/services/jwt.service';
import { verifySession } from '../../../application/services/sessionVerifier.service';
import { UserRole } from '../../../domain/entities/User.entity';

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

export const authenticate = (req: Request, res: Response, next: NextFunction): void => {
  void (async (): Promise<void> => {
    try {
      const authHeader = req.headers.authorization;

      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        res.status(401).json({
          success: false,
          message: 'No token provided',
        });
        return;
      }

      const token = authHeader.substring(7); // Remove 'Bearer ' prefix
      // Resolves the token against current user state, so a banned, demoted,
      // or signed-out account cannot keep using a token that has not expired.
      req.user = await verifySession(token);
      next();
    } catch (error) {
      res.status(401).json({
        success: false,
        message: error instanceof Error ? error.message : 'Invalid or expired token',
      });
    }
  })();
};

export const requireRole = (...roles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
      return;
    }

    if (!roles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        message: 'Insufficient permissions',
      });
      return;
    }

    next();
  };
};

export const requireAdmin = requireRole(UserRole.ADMIN);
export const requireAdminOrManager = requireRole(UserRole.ADMIN, UserRole.MANAGER);
