import { Request, Response, NextFunction } from 'express';
import { body, validationResult, ValidationChain } from 'express-validator';
import { UserRole } from '../../../domain/entities/User.entity';
import { PUZZLE_DIFFICULTIES, PUZZLE_GOALS } from '../../../domain/entities/Puzzle.entity';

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

const SQUARE_PATTERN = /^[a-h][1-8]$/;

/** Per-locale text fields: English is the required fallback, the rest optional. */
const localizedTextRules = (field: string, max: number, required: boolean): ValidationChain[] => [
  required
    ? // bail() stops at the first failure so a missing value reports the
      // intended message rather than isString()'s generic "Invalid value".
      body(`${field}.en`)
        .exists({ checkFalsy: true })
        .withMessage(`An English ${field} is required`)
        .bail()
        .isString()
        .trim()
        .isLength({ min: 1, max })
        .withMessage(`An English ${field} is required (max ${max} characters)`)
    : body(`${field}.en`).optional().isString().trim().isLength({ max }),
  body(`${field}.ru`).optional().isString().trim().isLength({ max }),
  body(`${field}.hy`).optional().isString().trim().isLength({ max }),
];

export const validateCreatePuzzle = validate([
  ...localizedTextRules('title', 120, true),
  ...localizedTextRules('description', 1000, false),
  body('fen').isString().trim().notEmpty().withMessage('A starting position is required'),
  body('solution').isArray({ min: 1 }).withMessage('A puzzle needs at least one solution move'),
  body('solution.*.from').isString().matches(SQUARE_PATTERN).withMessage('Each move needs a valid "from" square'),
  body('solution.*.to').isString().matches(SQUARE_PATTERN).withMessage('Each move needs a valid "to" square'),
  body('solution.*.promotion').optional().isIn(['n', 'b', 'r', 'q']),
  body('goal').optional().isIn(PUZZLE_GOALS),
  body('difficulty').optional().isIn(PUZZLE_DIFFICULTIES),
  ...localizedTextRules('hint', 300, false),
  body('levelId').optional({ values: 'falsy' }).isMongoId().withMessage('levelId must be a valid id'),
  body('order').optional().isInt({ min: 0 }),
  body('isPublished').optional().isBoolean(),
]);

export const validateUpdatePuzzle = validate([
  ...localizedTextRules('title', 120, false),
  ...localizedTextRules('description', 1000, false),
  body('fen').optional().isString().trim().notEmpty(),
  body('solution').optional().isArray({ min: 1 }).withMessage('A puzzle needs at least one solution move'),
  body('solution.*.from').optional().isString().matches(SQUARE_PATTERN),
  body('solution.*.to').optional().isString().matches(SQUARE_PATTERN),
  body('solution.*.promotion').optional().isIn(['n', 'b', 'r', 'q']),
  body('goal').optional().isIn(PUZZLE_GOALS),
  body('difficulty').optional().isIn(PUZZLE_DIFFICULTIES),
  ...localizedTextRules('hint', 300, false),
  body('levelId').optional({ values: 'falsy' }).isMongoId().withMessage('levelId must be a valid id'),
  body('order').optional().isInt({ min: 0 }),
  body('isPublished').optional().isBoolean(),
]);

export const validateCreateLevel = validate([
  ...localizedTextRules('title', 120, true),
  ...localizedTextRules('description', 1000, false),
  body('order').optional().isInt({ min: 0 }),
  body('isPublished').optional().isBoolean(),
]);

export const validateUpdateLevel = validate([
  ...localizedTextRules('title', 120, false),
  ...localizedTextRules('description', 1000, false),
  body('order').optional().isInt({ min: 0 }),
  body('isPublished').optional().isBoolean(),
]);

export const validateCheckPuzzleMove = validate([
  body('plyIndex').isInt({ min: 0 }).withMessage('plyIndex must be a non-negative integer'),
  body('from').isString().matches(SQUARE_PATTERN).withMessage('from must be a valid square, e.g. e2'),
  body('to').isString().matches(SQUARE_PATTERN).withMessage('to must be a valid square, e.g. e4'),
  body('promotion').optional().isIn(['n', 'b', 'r', 'q']),
  body('hintUsed').optional().isBoolean(),
]);

export const validateBlockEmail = validate([
  body('email').isEmail().withMessage('A valid email is required').normalizeEmail(),
  body('reason').optional().isString().trim().isLength({ max: 500 }).withMessage('Reason must be 500 characters or fewer'),
  body('deactivateExistingUser').optional().isBoolean(),
]);

export const validateUpdateProfile = validate([
  body('username').isString().trim().isLength({ min: 3, max: 20 }).withMessage('Username must be 3-20 characters'),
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
