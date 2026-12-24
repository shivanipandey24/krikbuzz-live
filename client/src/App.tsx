
import { useEffect, useState } from 'react';
import {
  Activity,
  Radio,
  RefreshCw,
  Trophy,
  MessageCircle,
  Sparkles
} from 'lucide-react';

import AuthPanel from './AuthPanel';
import PredictionPanel from './PredictionPanel';
import ChatPanel from './ChatPanel';
import AskPanel from './AskMatch';

type Match = {
  matchId: string;
  title: string;
  teamA: string;
  teamB: string;
  runs: number;
  wickets: number;
  legalBalls: number;
  nextSeq: number;
  overs: string;
  runRate: number;
};

type Ball = {
  seq: number;
  over: number;
  ballInOver: number;
  runs: number;
  wicket: boolean;
  legal: boolean;
  kind: string;
  commentary: string;
};

type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: 'fan' | 'admin';
};

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function App() {
  const [match, setMatch] = useState<Match | null>(null);
  const [balls, setBalls] = useState<Ball[]>([]);
  const [status, setStatus] = useState('Connecting to live match…');
  const [error, setError] = useState('');

  const [auth, setAuth] = useState<{
    token: string;
    user: AuthUser;
  } | null>(null);

  async function loadMatch() {
    try {
      setError('');

      const response = await fetch(`${API}/api/matches`);

      if (!response.ok) {
        throw new Error('Could not load matches');
      }

      const data = await response.json();

      const demo = data.matches.find(
        (item: Match) => item.matchId === 'demo'
      );

      if (!demo) {
        throw new Error('Demo match is not available yet');
      }

      const historyResponse = await fetch(
        `${API}/api/matches/demo/balls?since=${Math.max(
          0,
          demo.nextSeq - 12
        )}`
      );

      if (historyResponse.ok) {
        const history = await historyResponse.json();

        setBalls(
          (history.balls as Ball[])
            .filter(ball => ball.seq <= demo.nextSeq)
            .slice(-12)
            .reverse()
        );
      }

      setMatch(demo);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong'
      );
    }
  }

  // Load initial match data
  useEffect(() => {
    loadMatch();
  }, []);

  // Establish live WebSocket connection
  useEffect(() => {
    if (!match) return;

    let lastSeq = match.nextSeq;
    let socket: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout>;
    let stopped = false;

    const connect = () => {
      if (stopped) return;

      socket = new WebSocket(
        `${API.replace(/^http/, 'ws')}/ws?matchId=demo&since=${lastSeq}`
      );

      socket.onopen = () => {
        setStatus('LIVE · Connected');
      };

      socket.onmessage = event => {
        const message = JSON.parse(event.data);

        if (message.type === 'ball' && message.seq > lastSeq) {
          lastSeq = message.seq;

          setBalls(previous =>
            [message, ...previous].slice(0, 12)
          );

          setMatch(previous =>
            previous
              ? {
                  ...previous,
                  runs: previous.runs + message.runs,
                  wickets:
                    previous.wickets + (message.wicket ? 1 : 0),
                  legalBalls:
                    previous.legalBalls + (message.legal ? 1 : 0),
                  overs: `${Math.floor(
                    (previous.legalBalls +
                      (message.legal ? 1 : 0)) / 6
                  )}.${(
                    previous.legalBalls +
                    (message.legal ? 1 : 0)
                  ) % 6}`,
                  runRate:
                    (previous.runs + message.runs) /
                    Math.max(
                      (previous.legalBalls +
                        (message.legal ? 1 : 0)) / 6,
                      1 / 6
                    )
                }
              : previous
          );
        }
      };

      socket.onclose = () => {
        if (!stopped) {
          setStatus('Reconnecting…');
          reconnectTimer = setTimeout(connect, 1200);
        }
      };

      socket.onerror = () => {
        socket?.close();
      };
    };

    connect();

    return () => {
      stopped = true;
      clearTimeout(reconnectTimer);
      socket?.close();
    };
  }, [match?.matchId]);

  return (
    <main className="page-shell">

      {/* Header */}
      <header className="topbar">
        <a className="brand" href="#top">
          <span className="brand-mark">K</span>
          <span>
            KRik<span className="accent">buzz</span>
          </span>
        </a>

        <div className="top-actions">
          <span className="live-pill">
            <i /> {status}
          </span>

          <button
            className="icon-button"
            onClick={loadMatch}
            aria-label="Refresh match"
          >
            <RefreshCw size={17} />
          </button>
        </div>
      </header>

      {/* Hero */}
      <section className="hero" id="top">
        <div className="eyebrow">
          <Radio size={14} /> THE MATCH NEVER STOPS
        </div>

        <h1>
          Every ball.
          <br />
          <span>Every moment.</span>
        </h1>

        <p>
          Your live cricket universe. Follow the action as it happens.
        </p>
      </section>

      {error && (
        <div className="error" role="alert">
          {error}
        </div>
      )}

      {/* Live Scoreboard */}
      <section className="score-card" aria-label="Live match score">
        <div className="match-meta">
          <span className="live-label">
            <i /> LIVE MATCH
          </span>
          <span>DEMO MATCH · T20</span>
        </div>

        <div className="teams">
          <div>
            <div className="team-flag">🇮🇳</div>
            <h2>{match?.teamA || 'India'}</h2>
            <span className="team-sub">THE BLUE</span>
          </div>

          <div className="versus">VS</div>

          <div>
            <div className="team-flag">🇦🇺</div>
            <h2>{match?.teamB || 'Australia'}</h2>
            <span className="team-sub">THE GOLD</span>
          </div>
        </div>

        <div className="score-line">
          <strong>
            {match
              ? `${match.runs}/${match.wickets}`
              : '—/—'}
          </strong>

          <span>
            {match?.overs || '0.0'} <small>OVERS</small>
          </span>
        </div>

        <div className="score-stats">
          <div>
            <span>RUN RATE</span>
            <b>
              {match ? match.runRate.toFixed(2) : '—'}
            </b>
          </div>

          <div>
            <span>LEGAL BALLS</span>
            <b>{match?.legalBalls ?? '—'}</b>
          </div>

          <div>
            <span>LAST BALL</span>
            <b>
              {balls[0]
                ? balls[0].kind.toUpperCase()
                : 'WAITING'}
            </b>
          </div>
        </div>
      </section>

      {/* Ball-by-ball feed */}
      <div className="section-heading">
        <div>
          <span className="section-kicker">
            STRAIGHT FROM THE MIDDLE
          </span>
          <h2>Ball by ball</h2>
        </div>

        <span className="feed-status">
          <Activity size={15} /> LIVE FEED
        </span>
      </div>

      <section className="feed-card" aria-live="polite">
        {balls.length === 0 ? (
          <div className="empty">
            <Activity size={25} />
            <p>Waiting for the first delivery…</p>
          </div>
        ) : (
          balls.map(ball => (
            <article className="ball-row" key={ball.seq}>
              <div
                className={`ball-chip ${
                  ball.wicket
                    ? 'wicket'
                    : ball.runs === 4 || ball.runs === 6
                      ? 'boundary'
                      : ''
                }`}
              >
                {ball.wicket ? 'W' : ball.runs}
              </div>

              <div className="ball-copy">
                <strong>
                  {ball.over}.{ball.ballInOver} ·{' '}
                  {ball.kind.toUpperCase()}
                </strong>
                <p>{ball.commentary}</p>
              </div>

              <span className="seq">#{ball.seq}</span>
            </article>
          ))
        )}
      </section>

      {/* Authentication */}
      <section className="auth-area">
        {auth ? (
          <div>
            <h2>Welcome, {auth.user.name}!</h2>
            <p>You are logged in to Krikbuzz.</p>

            <button onClick={() => setAuth(null)}>
              Logout
            </button>
          </div>
        ) : (
          <AuthPanel
            onAuthSuccess={(token, user) => {
              setAuth({ token, user });
            }}
          />
        )}
      </section>

      {/* Features available to logged-in users */}
      {auth && (
        <>
          <PredictionPanel
            token={auth.token}
            matchId="demo"
          />

          <ChatPanel
            token={auth.token}
            matchId="demo"
          />

          <AskPanel
            token={auth.token}
            matchId="demo"
          />
        </>
      )}

      {/* Footer */}
      <footer>
        KRikbuzz Live <span>·</span> Built for fans, ball by ball.
      </footer>

    </main>
  );
}
