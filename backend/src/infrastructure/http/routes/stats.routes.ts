import { Router, Request, Response } from 'express';
import { StatsController } from '../controllers/stats.controller';

const router = Router();

router.get('/public', (req: Request, res: Response) => void StatsController.getPublic(req, res));

export default router;
