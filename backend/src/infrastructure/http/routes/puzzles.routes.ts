import { Router, Request, Response } from 'express';
import { PuzzlesController } from '../controllers/puzzles.controller';
import { authenticate, requireAdmin } from '../middleware/auth.middleware';
import {
  validateCreatePuzzle,
  validateUpdatePuzzle,
  validateCheckPuzzleMove,
} from '../middleware/validation.middleware';

const router = Router();

// Authoring puzzles is admin-only. The player-facing catalogue will get its
// own routes; everything here exposes the solution and must stay gated.
router.use(authenticate);
router.use(requireAdmin);

router.get('/', (req: Request, res: Response) => void PuzzlesController.getAll(req, res));
router.get('/:id', (req: Request, res: Response) => void PuzzlesController.getById(req, res));
// express-validator's ValidationChain middlewares return a Promise (they
// call next() themselves and Express doesn't await middleware), which trips
// no-misused-promises even though this is the library's documented usage.
// eslint-disable-next-line @typescript-eslint/no-misused-promises
router.post('/', validateCreatePuzzle, (req: Request, res: Response) => void PuzzlesController.create(req, res));
// eslint-disable-next-line @typescript-eslint/no-misused-promises
router.put('/:id', validateUpdatePuzzle, (req: Request, res: Response) => void PuzzlesController.update(req, res));
router.delete('/:id', (req: Request, res: Response) => void PuzzlesController.delete(req, res));
// Powers the admin's solving preview — validates one move against the line.
// eslint-disable-next-line @typescript-eslint/no-misused-promises
router.post('/:id/check-move', validateCheckPuzzleMove, (req: Request, res: Response) => void PuzzlesController.checkMove(req, res));

export default router;
