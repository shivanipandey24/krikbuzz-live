import { Router } from 'express';
import { Match } from '../models/Match';
import { Ball } from '../models/Ball';
import { calculateRunRate, formatOvers } from '../services/scoreboard';
import { AuthRequest, requireAdmin, requireAuth } from '../middleware/auth';
import { simulateOneBall } from '../services/simulator';

const router = Router();
router.get('/', async (_req, res, next) => {
  try {
    const matches = await Match.find().sort({ updatedAt: -1 }).lean();
    res.json({ matches: matches.map(m => ({ ...m, overs: formatOvers(m.legalBalls), runRate: calculateRunRate(m.runs, m.legalBalls) })) });
  } catch (error) { next(error); }
});

router.get('/:id/balls', async (req, res, next) => {
  try {
    const since = Math.max(0, Number(req.query.since || 0) || 0);
    const balls = await Ball.find({ matchId: req.params.id, seq: { $gt: since } }).sort({ seq: 1 }).lean();
    res.json({ balls });
  } catch (error) { next(error); }
});

router.post('/:id/simulate', requireAuth, requireAdmin, async (req: AuthRequest, res, next) => {
  try {
    const ball = await simulateOneBall(req.params.id);
    res.status(201).json({ ball });
  } catch (error) { next(error); }
});

export default router;
