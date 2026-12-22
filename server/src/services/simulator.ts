
import { Ball } from '../models/Ball';
import { Match } from '../models/Match';
import { publishBall } from '../sockets/hub';

const outcomes = [0, 0, 1, 1, 2, 3, 4, 4, 6, 0, 1, 2];

export async function simulateOneBall(matchId = 'demo') {
  let match = await Match.findOne({ matchId });

  if (!match) {
    throw new Error(`Match ${matchId} not found`);
  }

  // Start the next innings when the current innings is complete.
  if (match.wickets >= 10 || match.legalBalls >= 120) {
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

  // Update the match score and sequence.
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
