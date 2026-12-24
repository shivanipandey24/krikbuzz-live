
import { useState } from 'react';

interface AskPanelProps {
  token: string;
  matchId: string;
}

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
      const response = await fetch('http://localhost:5000/api/ask', {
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
    <section>
      <h2>Ask the Match 🏏</h2>
      <p>Have a question about the ongoing match? Ask our AI assistant!</p>

      <textarea
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
        placeholder="e.g. What is the current score?"
      />

      <button onClick={askQuestion} disabled={loading || !question.trim()}>
        {loading ? 'Thinking...' : 'Ask Question'}
      </button>

      {error && <p>{error}</p>}

      {answer && (
        <div>
          <h3>AI Answer</h3>
          <p>{answer}</p>
        </div>
      )}
    </section>
  );
}

export default AskPanel;
