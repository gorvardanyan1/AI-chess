import { Router } from 'express';
import { UsersController } from '../controllers/users.controller';
import { authenticate, requireAdmin } from '../middleware/auth.middleware';

const router = Router();

// All user routes require authentication and admin role
router.use(authenticate);
router.use(requireAdmin);

router.get('/', UsersController.getAll);
router.get('/:id', UsersController.getById);
router.put('/:id', UsersController.update);
router.delete('/:id', UsersController.delete);

export default router;
