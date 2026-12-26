
import { Router } from 'express';
import { Ball } from '../models/Ball';
import { Match } from '../models/Match';
import {
  calculateRunRate,
  formatOvers
} from '../services/scoreboard';

const router = Router();

type OverAggregate = {
  _id: {
    innings: number;
    over: number;
  };
  totalRuns: number;
  batsmanRuns: number;
  extras: number;
  wickets: number;
  legalBalls: number;
  fours: number;
  sixes: number;
  dotBalls: number;
};

router.get('/:matchId', async (req, res, next) => {
  try {
    const { matchId } = req.params;

    const match = await Match.findOne({ matchId })
      .select('matchId title teamA teamB status');

    if (!match) {
      return res.status(404).json({
        message: 'Match not found'
      });
    }

    // Calculate statistics directly from stored deliveries.
    const overStats = await Ball.aggregate<OverAggregate>([
      {
        $match: { matchId }
      },
      {
        $group: {
          _id: {
            innings: '$innings',
            over: '$over'
          },

          totalRuns: { $sum: '$runs' },
          batsmanRuns: { $sum: '$batsmanRuns' },
          extras: { $sum: '$extras' },

          wickets: {
            $sum: {
              $cond: ['$wicket', 1, 0]
            }
          },

          legalBalls: {
            $sum: {
              $cond: ['$legal', 1, 0]
            }
          },

          fours: {
            $sum: {
              $cond: [
                { $eq: ['$batsmanRuns', 4] },
                1,
                0
              ]
            }
          },

          sixes: {
            $sum: {
              $cond: [
                { $eq: ['$batsmanRuns', 6] },
                1,
                0
              ]
            }
          },

          dotBalls: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$legal', true] },
                    { $eq: ['$runs', 0] }
                  ]
                },
                1,
                0
              ]
            }
          }
        }
      },
      {
        $sort: {
          '_id.innings': 1,
          '_id.over': 1
        }
      }
    ]);

    // Combine over-level statistics into innings summaries.
    const inningsMap = new Map<number, {
      innings: number;
      totalRuns: number;
      batsmanRuns: number;
      extras: number;
      wickets: number;
      legalBalls: number;
      fours: number;
      sixes: number;
      dotBalls: number;
      overs: object[];
    }>();

    for (const item of overStats) {
      const inningsNumber = item._id.innings;

      if (!inningsMap.has(inningsNumber)) {
        inningsMap.set(inningsNumber, {
          innings: inningsNumber,
          totalRuns: 0,
          batsmanRuns: 0,
          extras: 0,
          wickets: 0,
          legalBalls: 0,
          fours: 0,
          sixes: 0,
          dotBalls: 0,
          overs: []
        });
      }

      const summary = inningsMap.get(inningsNumber)!;

      summary.totalRuns += item.totalRuns;
      summary.batsmanRuns += item.batsmanRuns;
      summary.extras += item.extras;
      summary.wickets += item.wickets;
      summary.legalBalls += item.legalBalls;
      summary.fours += item.fours;
      summary.sixes += item.sixes;
      summary.dotBalls += item.dotBalls;

      summary.overs.push({
        over: item._id.over + 1,
        runs: item.totalRuns,
        wickets: item.wickets,
        legalBalls: item.legalBalls
      });
    }

    const innings = Array.from(inningsMap.values()).map(
      summary => ({
        ...summary,
        oversBowled: formatOvers(summary.legalBalls),
        runRate: calculateRunRate(
          summary.totalRuns,
          summary.legalBalls
        )
      })
    );

    return res.json({
      match,
      innings
    });

  } catch (error) {
    next(error);
  }
});

export default router;
