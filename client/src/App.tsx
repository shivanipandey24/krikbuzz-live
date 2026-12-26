
import { useEffect, useState } from 'react';
import WinProbability from './WinProbability';
import MatchAnalytics from './MatchAnalytics';
import {
  Activity,
  Radio,
  RefreshCw,
  LayoutDashboard,
  Target,
  MessagesSquare,
  Bot,
  LogOut,
  UserRound,
  BarChart3
} from 'lucide-react';


import AuthPanel from './AuthPanel';
import PredictionPanel from './PredictionPanel';
import ChatPanel from './ChatPanel';
import AskPanel from './AskMatch';
import PlayerProfile from './PlayerProfile';

type Section =
  | 'dashboard'
  | 'analytics'
  | 'predictions'
  | 'chat'
  | 'ask'
  | 'profile'
  | 'probability';

type Match = {
  matchId: string;
  innings: number;
  title: string;
  teamA: string;
  teamB: string;
  runs: number;
  wickets: number;
  legalBalls: number;
  nextSeq: number;
  overs: string;
  runRate: number;
  status: string;
};

type Ball = {
  seq: number;
  innings: number;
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

const navigation = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'analytics', label: 'Match Analytics', icon: BarChart3 },
  { id: 'probability', label: 'Win Probability', icon: Activity },
  { id: 'predictions', label: 'Predictions', icon: Target },
  { id: 'chat', label: 'Fan Chat', icon: MessagesSquare },
  { id: 'ask', label: 'Ask Match', icon: Bot },
  { id: 'profile', label: 'Player Profile', icon: UserRound }
] as const;

export default function App() {
  const [activeSection, setActiveSection] =
    useState<Section>('dashboard');

  const [match, setMatch] = useState<Match | null>(null);
  const [balls, setBalls] = useState<Ball[]>([]);
  const [status, setStatus] = useState('Connecting to live match...');
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const [auth, setAuth] = useState<{
    token: string;
    user: AuthUser;
  } | null>(null);

  async function loadMatch() {
    try {
      setRefreshing(true);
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
        `${API}/api/matches/demo/balls?since=${Math.max(0, demo.nextSeq - 12)}`
      );

      if (historyResponse.ok) {
        const history = await historyResponse.json();

        setBalls(
          (history.balls as Ball[])
            .filter(
              ball =>
                ball.innings === demo.innings &&
                ball.seq <= demo.nextSeq
            )
            .slice(-12)
            .reverse()
        );
      }

      setMatch(demo);

      setStatus(
        demo.status === 'live'
          ? 'LIVE · Connecting...'
          : 'MATCH COMPLETED'
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Something went wrong'
      );
    } finally {
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadMatch();
  }, []);

  useEffect(() => {
    if (!match || match.status !== 'live') return;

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
        try {
          const message = JSON.parse(event.data);

          if (message.type === 'innings-reset') {
            lastSeq = message.nextSeq;

            setBalls([]);

            setMatch(previous =>
              previous
                ? {
                    ...previous,
                    innings: message.innings,
                    runs: 0,
                    wickets: 0,
                    legalBalls: 0,
                    nextSeq: message.nextSeq,
                    overs: '0.0',
                    runRate: 0,
                    status: 'live'
                  }
                : previous
            );

            setStatus('LIVE · Connected');
            return;
          }

          if (message.type === 'ball' && message.seq > lastSeq) {
            lastSeq = message.seq;

            setBalls(previous =>
              [message, ...previous].slice(0, 12)
            );

            setMatch(previous => {
              if (!previous) return previous;

              const legalBalls =
                previous.legalBalls + (message.legal ? 1 : 0);

              const runs = previous.runs + message.runs;

              const wickets =
                previous.wickets + (message.wicket ? 1 : 0);

              return {
                ...previous,
                runs,
                wickets,
                legalBalls,
                nextSeq: message.seq,
                overs: `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`,
                runRate:
                  legalBalls > 0
                    ? runs / (legalBalls / 6)
                    : 0
              };
            });
          }
        } catch {
          console.error('Invalid WebSocket message');
        }
      };

      socket.onclose = () => {
        if (!stopped) {
          setStatus('Reconnecting...');
          reconnectTimer = setTimeout(connect, 1200);
        }
      };

      socket.onerror = () => socket?.close();
    };

    connect();

    return () => {
      stopped = true;
      clearTimeout(reconnectTimer);
      socket?.close();
    };
  }, [match?.matchId, match?.status]);

  function renderDashboard() {
    return (
      <>
        <section className="hero">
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
              {match ? `${match.runs}/${match.wickets}` : '—/—'}
            </strong>

            <span>
              {match?.overs || '0.0'} <small>OVERS</small>
            </span>
          </div>

          <div className="score-stats">
            <div>
              <span>RUN RATE</span>
              <b>{match ? match.runRate.toFixed(2) : '—'}</b>
            </div>

            <div>
              <span>LEGAL BALLS</span>
              <b>{match?.legalBalls ?? '—'}</b>
            </div>

            <div>
              <span>LAST BALL</span>
              <b>{balls[0] ? balls[0].kind.toUpperCase() : 'WAITING'}</b>
            </div>
          </div>
        </section>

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
              <p>Waiting for the first delivery...</p>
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
                    {ball.over}.{ball.ballInOver} · {ball.kind.toUpperCase()}
                  </strong>
                  <p>{ball.commentary}</p>
                </div>

                <span className="seq">#{ball.seq}</span>
              </article>
            ))
          )}
        </section>

        <div className="section-heading">
          <div>
            <span className="section-kicker">JOIN THE ACTION</span>
            <h2>Fan community</h2>
          </div>
        </div>

        <section className="auth-area">
          {auth ? (
            <div className="welcome-panel">
              <div>
                <span className="section-kicker">YOUR FAN ACCOUNT</span>
                <h2>Welcome, {auth.user.name}!</h2>
                <p>You're part of the Krikbuzz community.</p>
              </div>

              <button
                className="secondary-button"
                onClick={() => setAuth(null)}
              >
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
      </>
    );
  }

  function renderActiveSection() {
    if (activeSection === 'dashboard') {
      return renderDashboard();
    }
    if (activeSection === 'analytics') {
      return <MatchAnalytics />;
}
   if (activeSection === 'probability') {
  return <WinProbability />;
}

    if (!auth) {
      return (
        <section className="login-required">
          <span className="section-kicker">FAN ACCESS</span>
          <h2>Login to continue</h2>
          <p>
            Sign in to access predictions, fan chat, Ask Match and your player profile.
          </p>

          <AuthPanel
            onAuthSuccess={(token, user) => {
              setAuth({ token, user });
            }}
          />
        </section>
      );
    }

    if (activeSection === 'predictions') {
      return (
        <>
          <div className="section-heading">
            <div>
              <span className="section-kicker">MAKE YOUR CALL</span>
              <h2>Match Predictions</h2>
            </div>
            <Target size={24} />
          </div>

          <PredictionPanel token={auth.token} matchId="demo" />
        </>
      );
    }

    if (activeSection === 'chat') {
      return (
        <>
          <div className="section-heading">
            <div>
              <span className="section-kicker">CONNECT WITH FANS</span>
              <h2>Fan Community Chat</h2>
            </div>
            <MessagesSquare size={24} />
          </div>

          <ChatPanel token={auth.token} matchId="demo" />
        </>
      );
    }

    if (activeSection === 'profile') {
      return <PlayerProfile token={auth.token} />;
    }

    return (
      <>
        <div className="section-heading">
          <div>
            <span className="section-kicker">YOUR CRICKET ASSISTANT</span>
            <h2>Ask Match</h2>
          </div>
          <Bot size={24} />
        </div>

        <AskPanel token={auth.token} matchId="demo" />
      </>
    );
  }

  return (
    <main className="app-layout">
      <aside className="sidebar">
        <a className="brand" href="#top">
          <span className="brand-mark">K</span>
          <span>
            KRik<span className="accent">buzz</span>
          </span>
        </a>

        <div className="sidebar-label">MAIN MENU</div>

        <nav className="sidebar-navigation">
          {navigation.map(item => {
            const Icon = item.icon;

            return (
              <button
                key={item.id}
                className={`nav-item ${
                  activeSection === item.id ? 'active' : ''
                }`}
                onClick={() => setActiveSection(item.id)}
              >
                <Icon size={19} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-live">
            <i />
            <span>{status}</span>
          </div>

          {auth ? (
            <div className="sidebar-user">
              <div className="user-avatar">
                {auth.user.name.charAt(0).toUpperCase()}
              </div>
              <div className="user-details">
                <strong>{auth.user.name}</strong>
                <small>{auth.user.role}</small>
              </div>
              <button
                className="logout-button"
                title="Logout"
                aria-label="Logout"
                onClick={() => setAuth(null)}
              >
                <LogOut size={17} />
              </button>
            </div>
          ) : (
            <p className="sidebar-guest">Welcome, cricket fan!</p>
          )}
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div>
            <span className="section-kicker">YOUR CRICKET UNIVERSE</span>
            <h2>
              {navigation.find(item => item.id === activeSection)?.label}
            </h2>
          </div>

          <div className="top-actions">
            <span className="live-pill">
              <i /> {status}
            </span>

            <button
              className={`icon-button ${refreshing ? 'refreshing' : ''}`}
              onClick={loadMatch}
              aria-label="Refresh match"
              disabled={refreshing}
            >
              <RefreshCw size={17} />
            </button>
          </div>
        </header>

        <div className="page-content" key={activeSection}>
          {renderActiveSection()}
        </div>

        <footer>
          KRikbuzz Live <span>·</span> Built for fans, ball by ball.
        </footer>
      </div>
    </main>
  );
}
