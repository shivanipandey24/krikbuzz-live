
import { Ball } from '../models/Ball';
import { Match } from '../models/Match';
import { publishBall } from '../sockets/hub';

const outcomes = [0, 0, 1, 1, 2, 3, 4, 4, 6, 0, 1, 2];

export async function simulateOneBall(matchId = 'demo') {
  const match = await Match.findOne({ matchId });

  if (!match) throw new Error(`Match ${matchId} not found`);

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

  if (updated.legalBalls >= 120 || updated.wickets >= 10) {
    await Match.updateOne(
      { matchId },
      { $set: { status: 'completed' } }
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
        title: 'India vs Australia - Live Demo',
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
