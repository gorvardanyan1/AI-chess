import { Router, Request, Response } from 'express';
import { UsersController } from '../controllers/users.controller';
import { authenticate, requireAdmin } from '../middleware/auth.middleware';
import { validateUpdateUser } from '../middleware/validation.middleware';

const router = Router();

// All user routes require authentication and admin role
router.use(authenticate);
router.use(requireAdmin);

router.get('/stats/dashboard', (req: Request, res: Response) => void UsersController.getDashboardStats(req, res));
router.get('/', (req: Request, res: Response) => void UsersController.getAll(req, res));
router.get('/:id', (req: Request, res: Response) => void UsersController.getById(req, res));
router.put('/:id', validateUpdateUser, (req: Request, res: Response) => void UsersController.update(req, res));
router.delete('/:id', (req: Request, res: Response) => void UsersController.delete(req, res));

export default router;
