import { Router, Request, Response } from 'express';
import { LevelsController } from '../controllers/levels.controller';
import { authenticate, requireAdmin } from '../middleware/auth.middleware';
import { validateCreateLevel, validateUpdateLevel } from '../middleware/validation.middleware';

const router = Router();

// Authoring levels is admin-only; learners read them through /api/tutorial.
router.use(authenticate);
router.use(requireAdmin);

router.get('/', (req: Request, res: Response) => void LevelsController.getAll(req, res));
// express-validator's ValidationChain middlewares return a Promise (they
// call next() themselves and Express doesn't await middleware), which trips
// no-misused-promises even though this is the library's documented usage.
// eslint-disable-next-line @typescript-eslint/no-misused-promises
router.post('/', validateCreateLevel, (req: Request, res: Response) => void LevelsController.create(req, res));
// eslint-disable-next-line @typescript-eslint/no-misused-promises
router.put('/:id', validateUpdateLevel, (req: Request, res: Response) => void LevelsController.update(req, res));
router.delete('/:id', (req: Request, res: Response) => void LevelsController.delete(req, res));

export default router;
