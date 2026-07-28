import { Router, Request, Response } from 'express';
import { SettingsController } from '../controllers/settings.controller';
import { authenticate, requireAdmin } from '../middleware/auth.middleware';
import { validateUpdateSettings } from '../middleware/validation.middleware';

const router = Router();

// Public route to get settings
router.get('/', (req: Request, res: Response) => void SettingsController.get(req, res));

// Admin-only route to update settings
router.put('/', authenticate, requireAdmin, validateUpdateSettings, (req: Request, res: Response) => void SettingsController.update(req, res));

export default router;
