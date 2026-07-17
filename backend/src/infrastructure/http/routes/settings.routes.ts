import { Router } from 'express';
import { SettingsController } from '../controllers/settings.controller';
import { authenticate, requireAdmin } from '../middleware/auth.middleware';

const router = Router();

// Public route to get settings
router.get('/', SettingsController.get);

// Admin-only route to update settings
router.put('/', authenticate, requireAdmin, SettingsController.update);

export default router;
