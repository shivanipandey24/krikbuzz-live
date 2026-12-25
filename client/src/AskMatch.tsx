
import { useState } from 'react';

interface AskPanelProps {
  token: string;
  matchId: string;
}

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';

function AskPanel({ token, matchId }: AskPanelProps) {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const askQuestion = async () => {
    if (!question.trim()) return;

    setLoading(true);
    setError('');
    setAnswer('');

    try {
      const response = await fetch(`${API}/api/ask`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          matchId,
          question: question.trim()
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to get an answer');
      }

      setAnswer(data.answer);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Something went wrong'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="ask-panel">
      <div className="panel-heading">
        <span className="panel-icon">AI</span>

        <div>
          <h2>Ask Krikbuzz AI</h2>
          <p>Your intelligent match companion</p>
        </div>
      </div>

      <textarea
        value={question}
        onChange={e => setQuestion(e.target.value)}
        placeholder="Ask about the current score, overs or match..."
        rows={3}
      />

      <button
        className="primary-button"
        onClick={askQuestion}
        disabled={loading || !question.trim()}
      >
        {loading ? 'Thinking...' : 'Ask Question'}
      </button>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      {answer && (
        <div className="ai-answer" aria-live="polite">
          <h3>AI Answer</h3>
          <p>{answer}</p>
        </div>
      )}
    </section>
  );
}

export default AskPanel;
