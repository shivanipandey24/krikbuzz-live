
import { useEffect, useState } from 'react';
import {
  Activity,
  Target,
  Trophy,
  Zap,
  RefreshCw
} from 'lucide-react';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';

type OverData = {
  over: number;
  runs: number;
  wickets: number;
  legalBalls: number;
};

type InningsData = {
  innings: number;
  totalRuns: number;
  batsmanRuns: number;
  extras: number;
  wickets: number;
  legalBalls: number;
  fours: number;
  sixes: number;
  dotBalls: number;
  oversBowled: string;
  runRate: number;
  overs: OverData[];
};

type AnalyticsResponse = {
  match: {
    matchId: string;
    title: string;
    teamA: string;
    teamB: string;
  };
  innings: InningsData[];
};

export default function MatchAnalytics() {
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [selectedInnings, setSelectedInnings] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadAnalytics() {
    try {
      setLoading(true);
      setError('');

      const response = await fetch(`${API}/api/analytics/demo`);

      if (!response.ok) {
        throw new Error('Unable to load match analytics');
      }

      const result: AnalyticsResponse = await response.json();

      setData(result);

      setSelectedInnings(previous => {
        if (
          previous !== null &&
          result.innings.some(item => item.innings === previous)
        ) {
          return previous;
        }

        return result.innings.length
          ? result.innings[result.innings.length - 1].innings
          : null;
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Something went wrong'
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAnalytics();

    const interval = setInterval(loadAnalytics, 10000);

    return () => clearInterval(interval);
  }, []);

  const currentInnings = data?.innings.find(
    item => item.innings === selectedInnings
  );

  const maxRuns = Math.max(
    1,
    ...(currentInnings?.overs.map(item => item.runs) || [])
  );

  if (loading && !data) {
    return <div className="analytics-message">Loading match analytics...</div>;
  }

  if (error && !data) {
    return (
      <div className="analytics-message analytics-error">
        <p>{error}</p>
        <button onClick={loadAnalytics}>Try again</button>
      </div>
    );
  }

  if (!data || data.innings.length === 0) {
    return (
      <div className="analytics-message">
        No innings data available yet. Wait for deliveries to be recorded.
      </div>
    );
  }

  return (
    <div className="analytics-page">
      <div className="analytics-intro">
        <div>
          <span className="section-kicker">DATA-DRIVEN MATCH INSIGHTS</span>
          <h2>Match Analytics</h2>
          <p>
            Statistical analysis calculated from recorded match deliveries.
          </p>
        </div>

        <button
          className="icon-button"
          onClick={loadAnalytics}
          disabled={loading}
          aria-label="Refresh analytics"
        >
          <RefreshCw size={17} />
        </button>
      </div>

      <div className="analytics-match-info">
        <span>{data.match.teamA} vs {data.match.teamB}</span>
        <span>{data.innings.length} recorded innings</span>
      </div>

      <div className="analytics-selector">
        <label htmlFor="innings-select">Select innings</label>
        <select
          id="innings-select"
          value={selectedInnings ?? ''}
          onChange={event => setSelectedInnings(Number(event.target.value))}
        >
          {data.innings.map(item => (
            <option key={item.innings} value={item.innings}>
              Innings {item.innings}
            </option>
          ))}
        </select>
      </div>

      {currentInnings && (
        <>
          <div className="analytics-stat-grid">
            <div className="analytics-stat-card">
              <Activity size={20} />
              <span>TOTAL RUNS</span>
              <strong>{currentInnings.totalRuns}</strong>
              <small>{currentInnings.wickets} wickets</small>
            </div>

            <div className="analytics-stat-card">
              <Target size={20} />
              <span>RUN RATE</span>
              <strong>{currentInnings.runRate.toFixed(2)}</strong>
              <small>{currentInnings.oversBowled} overs</small>
            </div>

            <div className="analytics-stat-card">
              <Trophy size={20} />
              <span>BOUNDARIES</span>
              <strong>{currentInnings.fours + currentInnings.sixes}</strong>
              <small>{currentInnings.fours} fours · {currentInnings.sixes} sixes</small>
            </div>

            <div className="analytics-stat-card">
              <Zap size={20} />
              <span>DOT BALLS</span>
              <strong>{currentInnings.dotBalls}</strong>
              <small>{currentInnings.extras} extras</small>
            </div>
          </div>

          <section className="analytics-panel">
            <div className="analytics-panel-heading">
              <div>
                <span className="section-kicker">SCORING PATTERN</span>
                <h3>Over-by-over runs</h3>
              </div>
              <span className="analytics-unit">RUNS</span>
            </div>

            <div className="over-chart">
              {currentInnings.overs.map(item => (
                <div className="over-column" key={item.over}>
                  <strong>{item.runs}</strong>

                  <div className="over-bar-track">
                    <div
                      className="over-bar"
                      style={{
                        height: `${(item.runs / maxRuns) * 100}%`
                      }}
                    />
                  </div>

                  <span>{item.over}</span>

                  {item.wickets > 0 && (
                    <small>{item.wickets}W</small>
                  )}
                </div>
              ))}
            </div>

            <p className="chart-caption">
              Runs scored in each over. W indicates wickets lost.
            </p>
          </section>

          <section className="analytics-panel">
            <div className="analytics-panel-heading">
              <div>
                <span className="section-kicker">RUN DISTRIBUTION</span>
                <h3>Scoring breakdown</h3>
              </div>
            </div>

            <div className="breakdown-row">
              <span>Batsman runs</span>
              <strong>{currentInnings.batsmanRuns}</strong>
            </div>

            <div className="breakdown-track">
              <div
                className="breakdown-fill"
                style={{
                  width: `${
                    currentInnings.totalRuns > 0
                      ? currentInnings.batsmanRuns / currentInnings.totalRuns * 100
                      : 0
                  }%`
                }}
              />
            </div>

            <div className="breakdown-row">
              <span>Extras</span>
              <strong>{currentInnings.extras}</strong>
            </div>

            <div className="breakdown-track">
              <div
                className="breakdown-fill extras-fill"
                style={{
                  width: `${
                    currentInnings.totalRuns > 0
                      ? currentInnings.extras / currentInnings.totalRuns * 100
                      : 0
                  }%`
                }}
              />
            </div>

            <div className="analytics-details">
              <div>
                <span>Legal deliveries</span>
                <strong>{currentInnings.legalBalls}</strong>
              </div>
              <div>
                <span>Wickets</span>
                <strong>{currentInnings.wickets}</strong>
              </div>
              <div>
                <span>Fours</span>
                <strong>{currentInnings.fours}</strong>
              </div>
              <div>
                <span>Sixes</span>
                <strong>{currentInnings.sixes}</strong>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
