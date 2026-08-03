import { Router, Request, Response } from 'express';
import { TutorialController } from '../controllers/tutorial.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validateCheckPuzzleMove } from '../middleware/validation.middleware';

const router = Router();

// Progress is per-account, so every tutorial route needs a signed-in learner.
router.use(authenticate);

router.get('/path', (req: Request, res: Response) => void TutorialController.getPath(req, res));
// express-validator's ValidationChain middlewares return a Promise (they
// call next() themselves and Express doesn't await middleware), which trips
// no-misused-promises even though this is the library's documented usage.
// eslint-disable-next-line @typescript-eslint/no-misused-promises
router.post('/puzzles/:id/move', validateCheckPuzzleMove, (req: Request, res: Response) => void TutorialController.solveMove(req, res));
router.get('/puzzles/:id/hint', (req: Request, res: Response) => void TutorialController.getHint(req, res));
router.post('/reset', (req: Request, res: Response) => void TutorialController.resetProgress(req, res));

export default router;
