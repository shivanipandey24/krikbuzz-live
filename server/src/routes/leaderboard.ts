
import { Router } from 'express';
import { Prediction } from '../models/Prediction';
import { User } from '../models/User';

const router = Router();

// Get leaderboard for a match.
router.get('/:matchId', async (req, res, next) => {
  try {
    const leaderboard = await Prediction.aggregate([
      {
        $match: {
          matchId: req.params.matchId
        }
      },
      {
        $group: {
          _id: '$userId',

          points: {
            $sum: '$points'
          },

          correctPredictions: {
            $sum: {
              $cond: [
                { $eq: ['$status', 'won'] },
                1,
                0
              ]
            }
          },

          totalPredictions: {
            $sum: {
              $cond: [
                { $in: ['$status', ['won', 'lost']] },
                1,
                0
              ]
            }
          }
        }
      },
      {
        $lookup: {
          from: User.collection.name,
          localField: '_id',
          foreignField: '_id',
          as: 'user'
        }
      },
      {
        $unwind: '$user'
      },
      {
        $project: {
          _id: 0,
          userId: '$_id',
          name: '$user.name',
          points: 1,
          correctPredictions: 1,
          totalPredictions: 1
        }
      },
      {
        $sort: {
          points: -1,
          correctPredictions: -1,
          name: 1
        }
      }
    ]);

    return res.json({ leaderboard });
  } catch (error) {
    next(error);
  }
});

export default router;
