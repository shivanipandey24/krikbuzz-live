
import { Ball } from '../models/Ball';
import { Match } from '../models/Match';
import { Prediction } from '../models/Prediction';
import { publishBall } from '../sockets/hub';

const outcomes = [0, 0, 1, 1, 2, 3, 4, 4, 6, 0, 1, 2];

// Calculate actual runs and award prediction points.
async function scoreCompletedOver(
  matchId: string,
  innings: number,
  over: number
) {
  const balls = await Ball.find({
    matchId,
    innings,
    over
  }).select('runs');

  const actualRuns = balls.reduce(
    (total, ball) => total + ball.runs,
    0
  );

  const predictions = await Prediction.find({
    matchId,
    innings,
    over,
    status: 'pending'
  });

  if (predictions.length === 0) return;

  const updates = predictions.map(prediction => {
    const correct = prediction.predictedRuns === actualRuns;

    const status: 'won' | 'lost' = correct ? 'won' : 'lost';

    return {
      updateOne: {
        filter: { _id: prediction._id },
        update: {
          $set: {
            actualRuns,
            status,
            points: correct ? 10 : 0
          }
        }
      }
    };
  });

  await Prediction.bulkWrite(updates);

  console.log(
    `Over ${over + 1} completed. Actual runs: ${actualRuns}. Scored ${predictions.length} predictions.`
  );
}

export async function simulateOneBall(matchId = 'demo') {
  let match = await Match.findOne({ matchId });

  if (!match) {
    throw new Error(`Match ${matchId} not found`);
  }

  // Start the next innings when the current innings is complete.
  if (match.wickets >= 10 || match.legalBalls >= 120) {
    // Score the final incomplete over, if necessary.
    if (match.legalBalls > 0) {
      const lastOver = Math.floor((match.legalBalls - 1) / 6);

      await scoreCompletedOver(
        matchId,
        match.innings,
        lastOver
      );
    }

    const nextInnings = match.innings >= 2 ? 1 : 2;

    match = await Match.findOneAndUpdate(
      { matchId },
      {
        $set: {
          innings: nextInnings,
          runs: 0,
          wickets: 0,
          legalBalls: 0,
          status: 'live'
        }
      },
      { new: true }
    );

    if (!match) {
      throw new Error('Could not restart the innings');
    }
  }

  // Generate a delivery.
  const legal = Math.random() > 0.08;
  const wicket = legal && Math.random() < 0.055;

  // A wide cannot score batsman runs.
  const batsmanRuns =
    !legal || wicket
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

  // Update match score and sequence.
  const updated = await Match.findOneAndUpdate(
    { matchId },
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

  if (!updated) {
    throw new Error('Match disappeared while simulating');
  }

  const battingTeam =
    updated.innings === 1 ? updated.teamA : updated.teamB;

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
    } ${battingTeam} now ${updated.runs}/${updated.wickets}.`
  });

  // Score predictions after the sixth legal delivery.
  if (legal && ballInOver === 6) {
    await scoreCompletedOver(
      matchId,
      updated.innings,
      over
    );
  }

  const payload = ball.toObject();
  publishBall(payload);

  return payload;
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

export function startSimulator() {
  let running = false;

  setInterval(async () => {
    if (running) return;

    running = true;

    try {
      await simulateOneBall('demo');
    } catch (error) {
      console.error('Simulator error:', error);
    } finally {
      running = false;
    }
  }, 3000);
}
