
import { Router } from 'express';
import { z } from 'zod';
import { estimateWinProbability } from '../services/winProbability';

const router = Router();

const scenarioSchema = z.object({
  targetRuns: z.number().int().min(1).max(500),
  currentRuns: z.number().int().min(0).max(500),
  wicketsLost: z.number().int().min(0).max(10),
  legalBalls: z.number().int().min(0).max(120)
}).refine(
  data => data.currentRuns < data.targetRuns,
  {
    message: 'The target has already been reached.',
    path: ['currentRuns']
  }
);

router.post('/estimate', (req, res, next) => {
  try {
    const parsed = scenarioSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        message: 'Invalid chase scenario',
        errors: parsed.error.issues
      });
    }

    const result = estimateWinProbability(parsed.data);

    return res.json({
      success: true,
      ...result
    });
  } catch (error) {
    next(error);
  }
});

export default router;
