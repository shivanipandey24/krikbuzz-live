
import { useState } from 'react';

type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: 'fan' | 'admin';
};

type AuthPanelProps = {
  onAuthSuccess: (token: string, user: AuthUser) => void;
};

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function AuthPanel({ onAuthSuccess }: AuthPanelProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await fetch(`${API}/api/auth/${mode}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(
          mode === 'signup'
            ? { name, email, password }
            : { email, password }
        )
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Authentication failed');
      }

      onAuthSuccess(data.token, data.user);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Something went wrong'
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="auth-panel">
      <h2>{mode === 'login' ? 'Welcome back!' : 'Join Krikbuzz'}</h2>
      <p>
        {mode === 'login'
          ? 'Login to participate in the match.'
          : 'Create an account to join the action.'}
      </p>

      <form onSubmit={handleSubmit}>
        {mode === 'signup' && (
          <input
            type="text"
            placeholder="Your name"
            value={name}
            onChange={e => setName(e.target.value)}
            minLength={2}
            maxLength={60}
            required
          />
        )}

        <input
          type="email"
          placeholder="Email address"
          value={email}
          onChange={e => setEmail(e.target.value)}
          required
        />

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          minLength={mode === 'signup' ? 8 : 1}
          required
        />

        {error && <p className="error" role="alert">{error}</p>}

        <button type="submit" disabled={loading}>
          {loading
            ? 'Please wait...'
            : mode === 'login'
              ? 'Login'
              : 'Create Account'}
        </button>
      </form>

      <p>
        {mode === 'login'
          ? "Don't have an account?"
          : 'Already have an account?'}
        {' '}
        <button
          type="button"
          onClick={() => {
            setMode(mode === 'login' ? 'signup' : 'login');
            setError('');
          }}
        >
          {mode === 'login' ? 'Sign up' : 'Login'}
        </button>
      </p>
    </section>
  );
}
