
import { useEffect, useState } from 'react';

type PredictionPanelProps = {
  token: string;
  matchId: string;
};

type LeaderboardEntry = {
  userId: string;
  name: string;
  points: number;
  correctPredictions: number;
  totalPredictions: number;
};

type PredictionEntry = {
  _id: string;
  innings: number;
  over: number;
  predictedRuns: number;
  actualRuns: number | null;
  points: number;
  status: 'pending' | 'won' | 'lost';
};

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function PredictionPanel({
  token,
  matchId
}: PredictionPanelProps) {
  const [predictedRuns, setPredictedRuns] = useState('10');
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [predictions, setPredictions] = useState<PredictionEntry[]>([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  async function loadLeaderboard() {
    try {
      const response = await fetch(
        `${API}/api/leaderboard/${matchId}`
      );

      if (!response.ok) throw new Error('Could not load leaderboard');

      const data = await response.json();
      setLeaderboard(data.leaderboard);
    } catch (error) {
      console.error(error);
    }
  }

  async function loadPredictionHistory() {
    try {
      const response = await fetch(
        `${API}/api/predictions/mine/${matchId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (!response.ok) {
        throw new Error('Could not load prediction history');
      }

      const data = await response.json();
      setPredictions(data.predictions);
    } catch (error) {
      console.error(error);
    }
  }

  useEffect(() => {
    loadLeaderboard();
    loadPredictionHistory();

    const interval = setInterval(() => {
      loadLeaderboard();
      loadPredictionHistory();
    }, 5000);

    return () => clearInterval(interval);
  }, [matchId, token]);

  // Calculate personal performance.
  const totalPredictions = predictions.length;

  const totalPoints = predictions.reduce(
    (total, prediction) => total + prediction.points,
    0
  );

  const totalWins = predictions.filter(
    prediction => prediction.status === 'won'
  ).length;

  const settledPredictions = predictions.filter(
    prediction => prediction.status !== 'pending'
  ).length;

  const accuracy = settledPredictions > 0
    ? Math.round((totalWins / settledPredictions) * 100)
    : 0;

  async function submitPrediction(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage('');

    const runs = Number(predictedRuns);

    if (!Number.isInteger(runs) || runs < 0 || runs > 36) {
      setMessage('Enter a whole number between 0 and 36.');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API}/api/predictions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          matchId,
          predictedRuns: runs
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Prediction failed');
      }

      setMessage('Prediction submitted successfully!');

      await Promise.all([
        loadLeaderboard(),
        loadPredictionHistory()
      ]);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'Something went wrong'
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="prediction-panel">
      <h2>Predict the next over</h2>
      <p>How many runs will be scored?</p>

      <form onSubmit={submitPrediction}>
        <input
          type="number"
          min="0"
          max="36"
          value={predictedRuns}
          onChange={e => setPredictedRuns(e.target.value)}
          required
        />

        <button type="submit" disabled={loading}>
          {loading ? 'Submitting...' : 'Submit Prediction'}
        </button>
      </form>

      {message && <p role="status">{message}</p>}

      <h3>My Performance</h3>

      <div className="performance-grid">
        <div className="performance-card">
          <span>Total Points</span>
          <strong>{totalPoints}</strong>
        </div>

        <div className="performance-card">
          <span>Predictions</span>
          <strong>{totalPredictions}</strong>
        </div>

        <div className="performance-card">
          <span>Wins</span>
          <strong>{totalWins}</strong>
        </div>

        <div className="performance-card">
          <span>Accuracy</span>
          <strong>{accuracy}%</strong>
        </div>
      </div>

      <h3>My Prediction History</h3>

      {predictions.length === 0 ? (
        <p>You haven't made any predictions yet.</p>
      ) : (
        predictions.map(prediction => (
          <div className="leaderboard-row" key={prediction._id}>
            <strong>
              Innings {prediction.innings} — Over {prediction.over + 1}
            </strong>

            <p>Predicted: {prediction.predictedRuns} runs</p>

            <p>
              Actual:{' '}
              {prediction.actualRuns === null
                ? 'Waiting for over completion'
                : `${prediction.actualRuns} runs`}
            </p>

            <p>Points: {prediction.points}</p>

            <span className={`prediction-status ${prediction.status}`}>
              {prediction.status.toUpperCase()}
            </span>
          </div>
        ))
      )}

      <h3>Leaderboard</h3>

      {leaderboard.length === 0 ? (
        <p>No predictions yet. Be the first!</p>
      ) : (
        leaderboard.map((entry, index) => {
          const entryAccuracy = entry.totalPredictions > 0
            ? Math.round(
                (entry.correctPredictions / entry.totalPredictions) * 100
              )
            : 0;

          return (
            <div className="leaderboard-row" key={entry.userId}>
              <span className="leaderboard-name">
                <span className={`rank rank-${index + 1}`}>
                  #{index + 1}
                </span>
                {entry.name}
              </span>

              <strong>{entry.points} points</strong>

              <small>
                {entry.correctPredictions}/{entry.totalPredictions} correct
                {' · '}
                {entryAccuracy}% accuracy
              </small>
            </div>
          );
        })
      )}
    </section>
  );
}
