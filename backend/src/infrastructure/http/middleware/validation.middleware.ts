import { Request, Response, NextFunction } from 'express';
import { body, validationResult, ValidationChain } from 'express-validator';
import { UserRole } from '../../../domain/entities/User.entity';

export const validate = (chains: ValidationChain[]) => {
  return [
    ...chains,
    (req: Request, res: Response, next: NextFunction): void => {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        res.status(400).json({
          success: false,
          message: errors.array()[0].msg,
          errors: errors.array(),
        });
        return;
      }
      next();
    },
  ];
};

export const validateUpdateUser = validate([
  body('username').optional().isString().trim().isLength({ min: 3, max: 20 }),
  body('email').optional().isEmail().normalizeEmail(),
  body('role').optional().isIn(Object.values(UserRole)),
  body('isActive').optional().isBoolean(),
]);

export const validateRegister = validate([
  body('username').isString().trim().isLength({ min: 3, max: 20 }).withMessage('Username must be 3-20 characters'),
  body('email').isEmail().withMessage('A valid email is required').normalizeEmail(),
  body('password').isString().isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
]);

export const validateLogin = validate([
  body('email').isEmail().withMessage('A valid email is required').normalizeEmail(),
  body('password').isString().notEmpty().withMessage('Password is required'),
]);

export const validateCreateGame = validate([
  body('opponent').isIn(['ai', 'human']).withMessage('opponent must be "ai" or "human"'),
  body('color').optional().isIn(['white', 'black', 'random']),
  body('aiDifficulty').optional().isInt({ min: 1, max: 10 }),
  body('timeControl.initial').optional().isInt({ min: 30 }),
  body('timeControl.increment').optional().isInt({ min: 0 }),
]);

export const validateMakeMove = validate([
  body('from').isString().matches(/^[a-h][1-8]$/).withMessage('from must be a valid square, e.g. e2'),
  body('to').isString().matches(/^[a-h][1-8]$/).withMessage('to must be a valid square, e.g. e4'),
  body('promotion').optional().isIn(['n', 'b', 'r', 'q']),
]);

export const validateUpdateSettings = validate([
  body('siteName').optional().isString().trim().isLength({ min: 1, max: 100 }),
  body('siteDescription').optional().isString().trim().isLength({ max: 500 }),
  body('maintenanceMode').optional().isBoolean(),
  body('allowRegistration').optional().isBoolean(),
  body('requireEmailVerification').optional().isBoolean(),
  body('maxConcurrentGames').optional().isInt({ min: 1, max: 20 }),
  body('defaultTimeControl.initial').optional().isInt({ min: 0 }),
  body('defaultTimeControl.increment').optional().isInt({ min: 0 }),
  body('aiDifficulty.min').optional().isInt({ min: 1 }),
  body('aiDifficulty.max').optional().isInt({ min: 1 }),
  body('aiDifficulty.default').optional().isInt({ min: 1 }),
]);
