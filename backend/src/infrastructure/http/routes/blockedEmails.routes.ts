import { Router, Request, Response } from 'express';
import { BlockedEmailsController } from '../controllers/blockedEmails.controller';
import { authenticate, requireAdmin } from '../middleware/auth.middleware';
import { validateBlockEmail } from '../middleware/validation.middleware';

const router = Router();

// Managing the blocklist is admin-only.
router.use(authenticate);
router.use(requireAdmin);

router.get('/', (req: Request, res: Response) => void BlockedEmailsController.getAll(req, res));
// express-validator's ValidationChain middlewares return a Promise (they
// call next() themselves and Express doesn't await middleware), which trips
// no-misused-promises even though this is the library's documented usage.
// eslint-disable-next-line @typescript-eslint/no-misused-promises
router.post('/', validateBlockEmail, (req: Request, res: Response) => void BlockedEmailsController.block(req, res));
router.delete('/:id', (req: Request, res: Response) => void BlockedEmailsController.unblock(req, res));

export default router;
