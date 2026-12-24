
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

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function PredictionPanel({
  token,
  matchId
}: PredictionPanelProps) {
  const [predictedRuns, setPredictedRuns] = useState('10');
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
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

  useEffect(() => {
    loadLeaderboard();
  }, [matchId]);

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
      await loadLeaderboard();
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

      <h3>Leaderboard</h3>

      {leaderboard.length === 0 ? (
        <p>No predictions yet. Be the first!</p>
      ) : (
        leaderboard.map((entry, index) => (
          <div className="leaderboard-row" key={entry.userId}>
            <span>#{index + 1} {entry.name}</span>
            <strong>{entry.points} points</strong>
            <small>
              {entry.correctPredictions}/{entry.totalPredictions} correct
            </small>
          </div>
        ))
      )}
    </section>
  );
}
