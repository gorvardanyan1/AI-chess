import { Router, Request, Response } from 'express';
import { GamesController } from '../controllers/games.controller';
import { authenticate } from '../middleware/auth.middleware';
import { maintenanceGate } from '../middleware/maintenance.middleware';
import { validateCreateGame, validateMakeMove } from '../middleware/validation.middleware';

const router = Router();

router.use(authenticate);
// maintenanceGate is async and calls next() itself rather than returning a
// value Express awaits — the documented pattern for async Express middleware.
// eslint-disable-next-line @typescript-eslint/no-misused-promises
router.use(maintenanceGate);

// express-validator's ValidationChain middlewares return a Promise (they
// call next() themselves and Express doesn't await middleware), which trips
// no-misused-promises even though this is the library's documented usage.
// eslint-disable-next-line @typescript-eslint/no-misused-promises
router.post('/', validateCreateGame, (req: Request, res: Response) => void GamesController.create(req, res));
router.get('/mine', (req: Request, res: Response) => void GamesController.getMyGames(req, res));
router.get('/:id', (req: Request, res: Response) => void GamesController.getById(req, res));
router.post('/:id/moves', validateMakeMove, (req: Request, res: Response) => void GamesController.makeMove(req, res));
router.post('/:id/resign', (req: Request, res: Response) => void GamesController.resign(req, res));

export default router;
