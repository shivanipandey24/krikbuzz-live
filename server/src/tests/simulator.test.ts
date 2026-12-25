
import 'dotenv/config';
import mongoose from 'mongoose';
import assert from 'node:assert/strict';

import { connectDatabase } from '../config/db';
import { Match } from '../models/Match';
import { Ball } from '../models/Ball';
import { simulateOneBall } from '../services/simulator';

async function testSimulator() {
  const uri = process.env.MONGODB_URI;

  if (!uri) throw new Error('MONGODB_URI is missing');

  const testIds = [
    'simulator-test-20-overs',
    'simulator-test-10-wickets',
    'simulator-test-final-over',
    'simulator-test-final-wicket'
  ];

  const originalRandom = Math.random;

  try {
    await connectDatabase(uri);

    await Match.deleteMany({ matchId: { $in: testIds } });
    await Ball.deleteMany({ matchId: { $in: testIds } });

    // Test an already completed 20-over match.
    await Match.create({
      matchId: testIds[0],
      title: '20-over limit test',
      status: 'live',
      legalBalls: 120,
      wickets: 5
    });

    assert.equal(await simulateOneBall(testIds[0]), null);

    let match = await Match.findOne({ matchId: testIds[0] });
    assert.equal(match?.status, 'completed');
    assert.equal(await Ball.countDocuments({ matchId: testIds[0] }), 0);

    console.log('PASS: 20-over limit');

    // Test an already completed 10-wicket match.
    await Match.create({
      matchId: testIds[1],
      title: '10-wicket limit test',
      status: 'live',
      legalBalls: 60,
      wickets: 10
    });

    assert.equal(await simulateOneBall(testIds[1]), null);

    match = await Match.findOne({ matchId: testIds[1] });
    assert.equal(match?.status, 'completed');
    assert.equal(await Ball.countDocuments({ matchId: testIds[1] }), 0);

    console.log('PASS: 10-wicket limit');

    // Test the actual 120th legal ball.
    await Match.create({
      matchId: testIds[2],
      title: 'Final over test',
      status: 'live',
      legalBalls: 119,
      wickets: 0
    });

    const values = [0.5, 0.5, 0.5];
    let index = 0;
    Math.random = () => values[index++] ?? 0.5;

    const finalBall = await simulateOneBall(testIds[2]);

    Math.random = originalRandom;

    assert.ok(finalBall);
    match = await Match.findOne({ matchId: testIds[2] });

    assert.equal(match?.legalBalls, 120);
    assert.equal(match?.status, 'completed');
    assert.equal(await Ball.countDocuments({ matchId: testIds[2] }), 1);

    console.log('PASS: Match completes on the 120th legal ball');

    // Test the actual 10th wicket.
    await Match.create({
      matchId: testIds[3],
      title: 'Final wicket test',
      status: 'live',
      legalBalls: 60,
      wickets: 9
    });

    const wicketValues = [0.5, 0.01];
    index = 0;
    Math.random = () => wicketValues[index++] ?? 0.5;

    const wicketBall = await simulateOneBall(testIds[3]);

    Math.random = originalRandom;

    assert.ok(wicketBall);
    match = await Match.findOne({ matchId: testIds[3] });

    assert.equal(wicketBall.wicket, true);
    assert.equal(match?.wickets, 10);
    assert.equal(match?.status, 'completed');
    assert.equal(await Ball.countDocuments({ matchId: testIds[3] }), 1);

    console.log('PASS: Match completes on the 10th wicket');

    console.log('PASS: All simulator tests completed');

  } finally {
    Math.random = originalRandom;

    await Match.deleteMany({ matchId: { $in: testIds } });
    await Ball.deleteMany({ matchId: { $in: testIds } });

    await mongoose.disconnect();
  }
}

testSimulator().catch(error => {
  console.error('Simulator test failed:', error);
  process.exitCode = 1;
});
