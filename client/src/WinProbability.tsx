
import { useState } from 'react';
import {
  Activity,
  Target,
  Brain,
  Gauge,
  ShieldCheck,
  BarChart3
} from 'lucide-react';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';

type WinProbabilityResult = {
  success: boolean;
  winProbability: number;
  winProbabilityPercent: number;
  runsNeeded: number;
  ballsRemaining: number;
  requiredRunRate: number | null;
  currentPhase: string;
  model: {
    name: string;
    version: number;
    trainingMatches: number;
    smoothingStrength: number;
  };
};

export default function WinProbability() {
  const [currentRuns, setCurrentRuns] = useState(100);
  const [targetRuns, setTargetRuns] = useState(160);
  const [wickets, setWickets] = useState(3);
  const [legalBalls, setLegalBalls] = useState(60);

  const [result, setResult] = useState<WinProbabilityResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const runsNeeded = Math.max(0, targetRuns - currentRuns);
  const ballsRemaining = 120 - legalBalls;
  const wicketsRemaining = 10 - wickets;

  const currentRunRate =
    legalBalls > 0
      ? (currentRuns / legalBalls) * 6
      : 0;

  const requiredRunRate =
    ballsRemaining > 0 && runsNeeded > 0
      ? (runsNeeded / ballsRemaining) * 6
      : 0;

  const isValid =
    Number.isInteger(currentRuns) &&
    Number.isInteger(targetRuns) &&
    Number.isInteger(wickets) &&
    Number.isInteger(legalBalls) &&
    currentRuns >= 0 &&
    currentRuns <= 500 &&
    targetRuns >= 1 &&
    targetRuns <= 500 &&
    wickets >= 0 &&
    wickets <= 10 &&
    legalBalls >= 0 &&
    legalBalls <= 120;

  const chaseCompleted = currentRuns >= targetRuns;
  const chaseUnsuccessful =
    !chaseCompleted && (wickets >= 10 || legalBalls >= 120);

  const probability = chaseCompleted
    ? 100
    : chaseUnsuccessful
      ? 0
      : result?.winProbabilityPercent ?? null;

  const difficulty = probability === null
    ? 'Awaiting calculation'
    : probability >= 70
      ? 'Comfortable chase'
      : probability >= 40
        ? 'Competitive chase'
        : probability >= 15
          ? 'Difficult chase'
          : 'Extremely difficult chase';

  async function calculateProbability() {
    if (!isValid) {
      setError('Please enter valid match values.');
      setResult(null);
      return;
    }

    setError('');
    setResult(null);

    // Handle completed or impossible scenarios locally.
    if (chaseCompleted || chaseUnsuccessful) {
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${API}/api/win-probability/estimate`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            targetRuns,
            currentRuns,
            wicketsLost: wickets,
            legalBalls
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || 'Unable to calculate win probability.'
        );
      }

      setResult(data as WinProbabilityResult);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong while calculating probability.'
      );
    } finally {
      setLoading(false);
    }
  }

  const explanation = probability === null
    ? 'Enter a chase scenario and calculate its win probability using the historical model.'
    : chaseCompleted
      ? 'The chasing team has already reached the target. The chase is complete.'
      : chaseUnsuccessful
        ? 'The innings has ended before the target was reached.'
        : [
            requiredRunRate > 12
              ? 'The required run rate is very high.'
              : requiredRunRate > 9
                ? 'The chasing team needs a strong scoring rate.'
                : 'The required scoring rate is manageable under the model.',
            wicketsRemaining <= 2
              ? 'Very few wickets remain.'
              : wicketsRemaining >= 7
                ? 'The batting team has several wickets available.'
                : 'The remaining wickets provide some batting resources.'
          ].join(' ');

  return (
    <div className="win-probability-page">

      {/* Heading */}
      <div className="analytics-intro">
        <div>
          <span className="analytics-unit">
            MATCH INTELLIGENCE
          </span>

          <h2>Win Probability Estimator</h2>

          <p>
            Estimate chase success using historical T20 match data.
          </p>
        </div>

        <Activity size={28} />
      </div>

      {/* Input section */}
      <div className="analytics-panel">
        <div className="analytics-panel-heading">
          <div>
            <span className="analytics-unit">
              CHASE SCENARIO
            </span>

            <h3>Enter match situation</h3>
          </div>

          <Target size={22} />
        </div>

        <div className="probability-input-grid">
          <label>
            Current runs
            <input
              type="number"
              min="0"
              max="500"
              value={currentRuns}
              onChange={e => {
                setCurrentRuns(Number(e.target.value));
                setResult(null);
                setError('');
              }}
            />
          </label>

          <label>
            Target score
            <input
              type="number"
              min="1"
              max="500"
              value={targetRuns}
              onChange={e => {
                setTargetRuns(Number(e.target.value));
                setResult(null);
                setError('');
              }}
            />
          </label>

          <label>
            Wickets lost
            <input
              type="number"
              min="0"
              max="10"
              value={wickets}
              onChange={e => {
                setWickets(Number(e.target.value));
                setResult(null);
                setError('');
              }}
            />
          </label>

          <label>
            Legal balls bowled
            <input
              type="number"
              min="0"
              max="120"
              value={legalBalls}
              onChange={e => {
                setLegalBalls(Number(e.target.value));
                setResult(null);
                setError('');
              }}
            />
          </label>
        </div>

        <div className="probability-situation">
          <div>
            <span>Runs required</span>
            <strong>{runsNeeded}</strong>
          </div>

          <div>
            <span>Balls remaining</span>
            <strong>{ballsRemaining}</strong>
          </div>

          <div>
            <span>Wickets remaining</span>
            <strong>{wicketsRemaining}</strong>
          </div>
        </div>

        <button
          type="button"
          onClick={calculateProbability}
          disabled={!isValid || loading}
        >
          {loading
            ? 'Calculating...'
            : 'Calculate Win Probability'}
        </button>

        {error && (
          <p className="analytics-message analytics-error">
            {error}
          </p>
        )}
      </div>

      {/* Main probability result */}
      <div className="analytics-panel probability-result">
        <span className="analytics-unit">
          HISTORICAL MODEL RESULT
        </span>

        {probability === null ? (
          <p className="analytics-message">
            Enter a valid scenario and click Calculate Win Probability.
          </p>
        ) : (
          <>
            <div className="probability-value">
              {probability.toFixed(2)}%
            </div>

            <div className="breakdown-track probability-track">
              <div
                className="breakdown-fill"
                style={{ width: `${probability}%` }}
              />
            </div>

            <h3>
              Estimated chase win probability
            </h3>

            <p className="chart-caption">
              {chaseCompleted
                ? 'Target reached.'
                : chaseUnsuccessful
                  ? 'Chase unsuccessful.'
                  : 'Calculated from historical state-dependent delivery distributions.'}
            </p>
          </>
        )}
      </div>

      {/* Match intelligence */}
      <div className="analytics-panel">
        <div className="analytics-panel-heading">
          <div>
            <span className="analytics-unit">
              MATCH INTELLIGENCE
            </span>

            <h3>Chase Analysis</h3>
          </div>

          <Brain size={22} />
        </div>

        <div className="analytics-details">
          <div>
            <span>Current run rate</span>
            <strong>{currentRunRate.toFixed(2)}</strong>
          </div>

          <div>
            <span>Required run rate</span>
            <strong>{requiredRunRate.toFixed(2)}</strong>
          </div>

          <div>
            <span>Chase difficulty</span>
            <strong>{difficulty}</strong>
          </div>

          <div>
            <span>Wickets available</span>
            <strong>{wicketsRemaining}/10</strong>
          </div>
        </div>

        <div className="probability-explanation">
          <div className="analytics-panel-heading">
            <h3>Why this estimate?</h3>
            <Gauge size={20} />
          </div>

          <p className="chart-caption">
            {explanation}
          </p>

          {result && (
            <p className="chart-caption">
              Model phase: {result.currentPhase}
            </p>
          )}
        </div>
      </div>

      {/* Model information */}
      <div className="analytics-panel">
        <div className="analytics-panel-heading">
          <div>
            <span className="analytics-unit">
              RESEARCH METHODOLOGY
            </span>

            <h3>Historical State-Dependent Model</h3>
          </div>

          <ShieldCheck size={22} />
        </div>

        <p className="chart-caption">
          The model was trained using 2,662 historical
          Men's T20 International matches from the
          Cricsheet dataset. An independent set of 666
          matches was kept separate for held-out evaluation.
        </p>

        <p className="chart-caption">
          It uses 48 match-state combinations formed from
          three innings phases, four wicket-loss groups,
          and four required-run-rate groups.
        </p>

        <p className="chart-caption">
          A joint probability distribution models runs,
          wickets and delivery type (legal delivery,
          wide or no-ball). Hierarchical smoothing with
          100 pseudo-counts handles sparse match states.
        </p>

        <p className="chart-caption">
          The probability is calculated using dynamic
          programming over the remaining deliveries.
          Unlike the previous Monte Carlo estimator,
          this calculation is deterministic for a given
          scenario and model version.
        </p>

        {result && (
          <>
            <div className="analytics-details">
              <div>
                <span>Training matches</span>
                <strong>{result.model.trainingMatches}</strong>
              </div>

              <div>
                <span>State combinations</span>
                <strong>48</strong>
              </div>

              <div>
                <span>Smoothing strength</span>
                <strong>{result.model.smoothingStrength}</strong>
              </div>

              <div>
                <span>Model version</span>
                <strong>{result.model.version}</strong>
              </div>
            </div>

            <p className="chart-caption">
              Model: {result.model.name}
            </p>
          </>
        )}

        <p className="chart-caption">
          The model is experimental. Historical evaluation
          does not guarantee calibration or predictive
          accuracy for every competition, team or match.
        </p>
      </div>

      {/* Evaluation information */}
      <div className="analytics-panel">
        <div className="analytics-panel-heading">
          <h3>Research Evaluation</h3>
          <BarChart3 size={22} />
        </div>

        <p className="chart-caption">
          In held-out evaluation, the state-dependent model
          outperformed the revised phase-level model on
          Brier score and log loss at the 5, 10 and 15-over
          checkpoints. These results were further assessed
          using match-level bootstrap confidence intervals.
        </p>

        <p className="chart-caption">
          The probability shown above is a model estimate,
          not a guarantee of the match outcome.
        </p>
      </div>

    </div>
  );
}
