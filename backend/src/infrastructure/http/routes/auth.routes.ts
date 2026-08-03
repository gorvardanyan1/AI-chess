import { Router, Request, Response } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validateRegister, validateLogin, validateUpdateProfile } from '../middleware/validation.middleware';
import { maintenanceGate } from '../middleware/maintenance.middleware';
import { authRateLimit, registerRateLimit } from '../middleware/rateLimit.middleware';

const router = Router();

// express-validator's ValidationChain middlewares return a Promise (they
// call next() themselves and Express doesn't await middleware), which trips
// no-misused-promises even though this is the library's documented usage.
// eslint-disable-next-line @typescript-eslint/no-misused-promises
router.post('/register', registerRateLimit, maintenanceGate, validateRegister, (req: Request, res: Response) => void AuthController.register(req, res));
router.post('/login', authRateLimit, validateLogin, (req: Request, res: Response) => void AuthController.login(req, res));
router.post('/refresh-token', authRateLimit, (req: Request, res: Response) => void AuthController.refreshToken(req, res));
router.get('/profile', authenticate, (req: Request, res: Response) => void AuthController.getProfile(req, res));
// eslint-disable-next-line @typescript-eslint/no-misused-promises
router.patch('/profile', authenticate, validateUpdateProfile, (req: Request, res: Response) => void AuthController.updateProfile(req, res));
router.post('/change-password', authenticate, authRateLimit, (req: Request, res: Response) => void AuthController.changePassword(req, res));

export default router;
