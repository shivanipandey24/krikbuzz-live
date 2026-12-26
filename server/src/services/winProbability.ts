
import fs from 'fs';
import path from 'path';

type OutcomeCategory = 'legal' | 'wide' | 'noBall';

interface StateDistribution {
  observations: number;
  distribution: Record<string, number>;
}

interface ModelData {
  metadata: {
    modelName: string;
    version: number;
    trainingMatches: number;
    heldOutMatches: number;
    smoothingStrength: number;
    stateCount: number;
  };
  stateDistributions: Record<string, StateDistribution>;
}

interface Scenario {
  targetRuns: number;
  currentRuns: number;
  wicketsLost: number;
  legalBalls: number;
}

interface ParsedOutcome {
  category: OutcomeCategory;
  runs: number;
  wickets: number;
  probability: number;
}

const MODEL_PATH = path.resolve(
  __dirname,
  '../../data/state-dependent-production-model.json'
);

function loadModel(): ModelData {
  if (!fs.existsSync(MODEL_PATH)) {
    throw new Error(`Win probability model not found: ${MODEL_PATH}`);
  }

  const model = JSON.parse(
    fs.readFileSync(MODEL_PATH, 'utf8')
  ) as ModelData;

  if (
    !model.metadata ||
    model.metadata.stateCount !== 48 ||
    !model.stateDistributions
  ) {
    throw new Error('Invalid win probability model file.');
  }

  return model;
}

const model = loadModel();

function getPhase(ballsUsed: number): string {
  if (ballsUsed < 36) return 'Powerplay';
  if (ballsUsed < 90) return 'Middle';
  return 'Death';
}

function getWicketGroup(wicketsLost: number): string {
  const wickets = Math.min(9, wicketsLost);

  if (wickets < 3) return '0-2';
  if (wickets < 6) return '3-5';
  if (wickets < 8) return '6-7';

  return '8-9';
}

function getRateGroup(
  runsNeeded: number,
  ballsRemaining: number
): string {
  const requiredRate = runsNeeded * 6 / ballsRemaining;

  if (requiredRate < 5) return '0-5';
  if (requiredRate < 8) return '5-8';
  if (requiredRate < 11) return '8-11';

  return '>11';
}

function getOutcomes(
  distribution: Record<string, number>
): ParsedOutcome[] {
  return Object.entries(distribution).map(([key, probability]) => {
    const [category, runsText, wicketsText] = key.split('|');

    if (
      !['legal', 'wide', 'noBall'].includes(category) ||
      runsText === undefined ||
      wicketsText === undefined
    ) {
      throw new Error(`Invalid model outcome: ${key}`);
    }

    return {
      category: category as OutcomeCategory,
      runs: Number(runsText),
      wickets: Number(wicketsText),
      probability
    };
  });
}

export function estimateWinProbability(scenario: Scenario) {
  const {
    targetRuns,
    currentRuns,
    wicketsLost,
    legalBalls
  } = scenario;

  const initialNeed = Math.max(0, targetRuns - currentRuns);
  const initialBallsRemaining = 120 - legalBalls;

  const memo = new Map<string, number>();

  function predict(
    runsNeeded: number,
    wickets: number,
    ballsRemaining: number
  ): number {
    if (runsNeeded <= 0) return 1;

    if (wickets >= 10 || ballsRemaining <= 0) return 0;

    const memoKey = `${runsNeeded}|${wickets}|${ballsRemaining}`;

    const cached = memo.get(memoKey);

    if (cached !== undefined) return cached;

    const ballsUsed = 120 - ballsRemaining;
    const phase = getPhase(ballsUsed);
    const wicketGroup = getWicketGroup(wickets);
    const rateGroup = getRateGroup(
      runsNeeded,
      ballsRemaining
    );

    const stateKey = `${phase}|${wicketGroup}|${rateGroup}`;
    const state = model.stateDistributions[stateKey];

    if (!state) {
      throw new Error(`Model state not found: ${stateKey}`);
    }

    const outcomes = getOutcomes(state.distribution);

    let probability = 0;

    for (const outcome of outcomes) {
      const consumesBall = outcome.category === 'legal';

      const nextBallsRemaining = ballsRemaining -
        (consumesBall ? 1 : 0);

      const nextNeed = runsNeeded - outcome.runs;
      const nextWickets = wickets + outcome.wickets;

      probability += outcome.probability * predict(
        nextNeed,
        nextWickets,
        nextBallsRemaining
      );
    }

    memo.set(memoKey, probability);

    return probability;
  }

  const winProbability = predict(
    initialNeed,
    wicketsLost,
    initialBallsRemaining
  );

  return {
    winProbability,
    winProbabilityPercent: Number(
      (winProbability * 100).toFixed(2)
    ),
    runsNeeded: initialNeed,
    ballsRemaining: initialBallsRemaining,
    requiredRunRate: initialBallsRemaining > 0
      ? Number(
          (initialNeed * 6 / initialBallsRemaining).toFixed(2)
        )
      : null,
    currentPhase: getPhase(legalBalls),
    model: {
      name: model.metadata.modelName,
      version: model.metadata.version,
      trainingMatches: model.metadata.trainingMatches,
      smoothingStrength: model.metadata.smoothingStrength
    }
  };
}
