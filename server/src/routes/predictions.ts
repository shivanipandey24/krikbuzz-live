
import { Router } from 'express';
import { z } from 'zod';
import { Ball } from '../models/Ball';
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
  console.log('Received body:', req.body);
  console.log('Validation errors:', parsed.error.issues);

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

    // Find the current over.
    const currentOver = Math.floor(match.legalBalls / 6);

    // Check whether a ball has already started this over.
    const currentOverStarted = await Ball.exists({
      matchId: match.matchId,
      innings: match.innings,
      over: currentOver
    });

    // Select the next over if the current one has started.
    const targetOver = currentOverStarted
      ? currentOver + 1
      : currentOver;

    const prediction = await Prediction.create({
      userId: req.user!.id,
      matchId: match.matchId,
      innings: match.innings,
      over: targetOver,
      predictedRuns: parsed.data.predictedRuns
    });
    console.log('Prediction assigned:', {
  innings: prediction.innings,
  over: prediction.over,
  predictedRuns: prediction.predictedRuns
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