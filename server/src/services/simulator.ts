
import { Ball } from '../models/Ball';
import { Match } from '../models/Match';
import { Prediction } from '../models/Prediction';
import {
  publishBall,
  publishInningsReset
} from '../sockets/hub';
import { calculatePredictionPoints } from '../utils/scoring';

const outcomes = [0, 0, 1, 1, 2, 3, 4, 4, 6, 0, 1, 2];

// Evaluate predictions after an over is completed.
async function evaluateOverPredictions(
  matchId: string,
  innings: number,
  over: number
) {
  const balls = await Ball.find({
    matchId,
    innings,
    over
  });

  // An over is complete after six legal deliveries.
  const legalBalls = balls.filter(ball => ball.legal).length;

  if (legalBalls < 6) return;

  // Total runs include extras.
  const actualRuns = balls.reduce(
    (total, ball) => total + ball.runs,
    0
  );

  // Find predictions that have not been evaluated.
  const predictions = await Prediction.find({
    matchId,
    innings,
    over,
    status: 'pending'
  });

  for (const prediction of predictions) {
    const points = calculatePredictionPoints(
      prediction.predictedRuns,
      actualRuns
    );

    prediction.actualRuns = actualRuns;
    prediction.points = points;
    prediction.status = points > 0 ? 'won' : 'lost';

    await prediction.save();
  }

  console.log(
    `Over ${over + 1} completed: ${actualRuns} runs. ` +
    `Evaluated ${predictions.length} predictions.`
  );
}

export async function simulateOneBall(matchId = 'demo') {
  const match = await Match.findOne({ matchId });

  if (!match) {
    throw new Error(`Match ${matchId} not found`);
  }

  if (
    match.status !== 'live' ||
    match.legalBalls >= 120 ||
    match.wickets >= 10
  ) {
    if (match.status === 'live') {
      await Match.updateOne(
        { matchId, status: 'live' },
        { $set: { status: 'completed' } }
      );
    }

    return null;
  }

  const legal = Math.random() > 0.08;
  const wicket = legal && Math.random() < 0.055;

  const batsmanRuns = wicket
    ? 0
    : outcomes[Math.floor(Math.random() * outcomes.length)];

  const extras = legal ? 0 : 1;
  const runs = batsmanRuns + extras;

  const over = Math.floor(match.legalBalls / 6);
  const ballInOver = (match.legalBalls % 6) + 1;

  const kind = wicket
    ? 'wicket'
    : !legal
      ? 'wide'
      : batsmanRuns === 4
        ? 'four'
        : batsmanRuns === 6
          ? 'six'
          : batsmanRuns === 0
            ? 'dot'
            : 'runs';

  const updated = await Match.findOneAndUpdate(
    {
      matchId,
      status: 'live',
      legalBalls: { $lt: 120 },
      wickets: { $lt: 10 }
    },
    {
      $inc: {
        nextSeq: 1,
        runs,
        wickets: wicket ? 1 : 0,
        legalBalls: legal ? 1 : 0
      }
    },
    { new: true }
  );

  if (!updated) return null;

  const ball = await Ball.create({
    matchId,
    seq: updated.nextSeq,
    innings: updated.innings,
    over,
    ballInOver,
    runs,
    batsmanRuns,
    extras,
    wicket,
    legal,
    kind,
    commentary: `${
      kind === 'wicket'
        ? 'Wicket!'
        : kind === 'four'
          ? 'FOUR!'
          : kind === 'six'
            ? 'SIX!'
            : `${runs} run${runs === 1 ? '' : 's'}.`
    } ${updated.teamA} now ${updated.runs}/${updated.wickets}.`
  });

  // Evaluate predictions after every completed over.
  if (
    updated.legalBalls > 0 &&
    updated.legalBalls % 6 === 0
  ) {
    await evaluateOverPredictions(
      matchId,
      updated.innings,
      over
    );
  }

  // Complete the innings when 20 overs or 10 wickets are reached.
  if (updated.legalBalls >= 120 || updated.wickets >= 10) {
    await Match.updateOne(
      { matchId },
      { $set: { status: 'completed' } }
    );
  }

  publishBall(ball.toObject());

  return ball;
}

export async function ensureDemoMatch() {
  await Match.updateOne(
    { matchId: 'demo' },
    {
      $setOnInsert: {
        matchId: 'demo',
        title: 'India vs Australia · Live Demo',
        teamA: 'India',
        teamB: 'Australia',
        status: 'live'
      }
    },
    { upsert: true }
  );
}

async function restartCompletedMatch() {
  const updated = await Match.findOneAndUpdate(
    {
      matchId: 'demo',
      status: 'completed'
    },
    {
      $set: {
        status: 'live',
        runs: 0,
        wickets: 0,
        legalBalls: 0
      },
      $inc: {
        innings: 1
      }
    },
    { new: true }
  );

  if (!updated) return false;

  publishInningsReset({
    matchId: updated.matchId,
    innings: updated.innings,
    nextSeq: updated.nextSeq
  });

  console.log(`Demo match restarted: innings ${updated.innings}`);

  return true;
}

export function startSimulator() {
  let running = false;

  setInterval(async () => {
    if (running) return;

    running = true;

    try {
      const match = await Match.findOne({ matchId: 'demo' });

      if (!match) {
        await ensureDemoMatch();
        return;
      }

      if (match.status === 'completed') {
        await restartCompletedMatch();
        return;
      }

      await simulateOneBall('demo');
    } catch (error) {
      console.error('Simulator error:', error);
    } finally {
      running = false;
    }
  }, 3000);
}
