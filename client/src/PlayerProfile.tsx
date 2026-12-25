
import { useEffect, useState } from 'react';

type PlayerProfileProps = {
  token: string;
};

type Profile = {
  id: string;
  name: string;
  email: string;
  role: string;
  joinedAt: string;
};

type Statistics = {
  totalPoints: number;
  totalPredictions: number;
  settledPredictions: number;
  totalWins: number;
  totalLosses: number;
  pendingPredictions: number;
  accuracy: number;
};

type Prediction = {
  _id: string;
  innings: number;
  over: number;
  predictedRuns: number;
  actualRuns: number | null;
  points: number;
  status: 'pending' | 'won' | 'lost';
};

type ProfileResponse = {
  profile: Profile;
  statistics: Statistics;
  recentPredictions: Prediction[];
};

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function PlayerProfile({ token }: PlayerProfileProps) {
  const [data, setData] = useState<ProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadProfile() {
      try {
        setLoading(true);
        setError('');

        const response = await fetch(`${API}/api/profile/me`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || 'Could not load profile');
        }

        setData(result);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Something went wrong'
        );
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, [token]);

  if (loading) {
    return <div className="empty">Loading your profile...</div>;
  }

  if (error) {
    return <div className="error">{error}</div>;
  }

  if (!data) {
    return <div className="empty">Profile not available.</div>;
  }

  const { profile, statistics, recentPredictions } = data;

  return (
    <section className="profile-page">
      <div className="profile-header">
        <div className="profile-avatar">
          {profile.name.charAt(0).toUpperCase()}
        </div>

        <div>
          <span className="section-kicker">PLAYER ACCOUNT</span>
          <h2>{profile.name}</h2>
          <p>{profile.email}</p>
          <small>
            Member since{' '}
            {new Date(profile.joinedAt).toLocaleDateString()}
          </small>
        </div>
      </div>

      <div className="section-heading">
        <div>
          <span className="section-kicker">YOUR PERFORMANCE</span>
          <h2>Player Statistics</h2>
        </div>
      </div>

      <div className="performance-grid">
        <div className="performance-card">
          <span>TOTAL POINTS</span>
          <strong>{statistics.totalPoints}</strong>
        </div>

        <div className="performance-card">
          <span>ACCURACY</span>
          <strong>{statistics.accuracy}%</strong>
        </div>

        <div className="performance-card">
          <span>TOTAL PREDICTIONS</span>
          <strong>{statistics.totalPredictions}</strong>
        </div>

        <div className="performance-card">
          <span>WINS</span>
          <strong>{statistics.totalWins}</strong>
        </div>

        <div className="performance-card">
          <span>LOSSES</span>
          <strong>{statistics.totalLosses}</strong>
        </div>

        <div className="performance-card">
          <span>PENDING</span>
          <strong>{statistics.pendingPredictions}</strong>
        </div>
      </div>

      <section className="prediction-panel profile-history">
        <span className="section-kicker">YOUR MATCH ACTIVITY</span>
        <h2>Recent Predictions</h2>
        <p>Your latest prediction history and earned points.</p>

        {recentPredictions.length === 0 ? (
          <div className="empty">
            No predictions yet. Start predicting to build your record!
          </div>
        ) : (
          <div className="profile-history-list">
            {recentPredictions.map(prediction => (
              <div className="profile-history-row" key={prediction._id}>
                <div className="profile-prediction-info">
                  <strong>
                    Innings {prediction.innings} · Over {prediction.over + 1}
                  </strong>

                  <span>
                    Predicted: {prediction.predictedRuns} runs
                  </span>

                  <span>
                    Actual:{' '}
                    {prediction.actualRuns === null
                      ? 'Waiting'
                      : `${prediction.actualRuns} runs`}
                  </span>
                </div>

                <div className="profile-prediction-result">
                  <span className={`prediction-status ${prediction.status}`}>
                    {prediction.status.toUpperCase()}
                  </span>

                  <strong>{prediction.points} pts</strong>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </section>
  );
}
