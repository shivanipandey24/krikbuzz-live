
import { Router } from 'express';
import { z } from 'zod';
import { Prediction } from '../models/Prediction';
import { Match } from '../models/Match';
import { AuthRequest, requireAuth } from '../middleware/auth';

const router = Router();

const predictionSchema = z.object({
  matchId: z.string().min(1),
  predictedRuns: z.number().int().min(0).max(36)
});

// Submit a prediction for the next over.
router.post('/', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const parsed = predictionSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        message: 'Invalid prediction details'
      });
    }

    const match = await Match.findOne({
      matchId: parsed.data.matchId,
      status: 'live'
    });

    if (!match) {
      return res.status(404).json({
        message: 'Live match not found'
      });
    }

    // Predict the next over, not the over currently in progress.
    const targetOver = Math.floor(match.legalBalls / 6) + 1;

    const prediction = await Prediction.create({
      userId: req.user!.id,
      matchId: match.matchId,
      innings: match.innings,
      over: targetOver,
      predictedRuns: parsed.data.predictedRuns
    });

    return res.status(201).json({
      message: 'Prediction submitted successfully',
      prediction
    });

  } catch (error: any) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: 'You have already predicted this over'
      });
    }

    next(error);
  }
});

// Get the logged-in user's predictions.
router.get('/mine/:matchId', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const predictions = await Prediction.find({
      userId: req.user!.id,
      matchId: req.params.matchId
    }).sort({ innings: 1, over: 1 });

    return res.json({ predictions });

  } catch (error) {
    next(error);
  }
});

export default router;

