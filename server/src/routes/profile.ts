
import { Router } from 'express';
import { Prediction } from '../models/Prediction';
import { User } from '../models/User';
import { AuthRequest, requireAuth } from '../middleware/auth';

const router = Router();

// Get the logged-in player's profile and statistics.
router.get('/me', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const user = await User.findById(req.user!.id).select(
      'name email role createdAt'
    );

    if (!user) {
      return res.status(404).json({
        message: 'Player not found'
      });
    }

    const predictions = await Prediction.find({
      userId: req.user!.id
    }).sort({ createdAt: -1 });

    const settledPredictions = predictions.filter(
      prediction =>
        prediction.status === 'won' ||
        prediction.status === 'lost'
    );

    const totalPredictions = predictions.length;

    const totalWins = settledPredictions.filter(
      prediction => prediction.status === 'won'
    ).length;

    const totalLosses = settledPredictions.filter(
      prediction => prediction.status === 'lost'
    ).length;

    const pendingPredictions = predictions.filter(
      prediction => prediction.status === 'pending'
    ).length;

    const totalPoints = predictions.reduce(
      (total, prediction) => total + prediction.points,
      0
    );

    const accuracy = settledPredictions.length > 0
      ? Number(
          ((totalWins / settledPredictions.length) * 100).toFixed(2)
        )
      : 0;

    return res.json({
      profile: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        joinedAt: user.createdAt
      },
      statistics: {
        totalPoints,
        totalPredictions,
        settledPredictions: settledPredictions.length,
        totalWins,
        totalLosses,
        pendingPredictions,
        accuracy
      },
      recentPredictions: predictions.slice(0, 10)
    });

  } catch (error) {
    next(error);
  }
});

export default router;
