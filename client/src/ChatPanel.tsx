
import { useCallback, useEffect, useState } from 'react';

type ChatMessage = {
  _id: string;
  userName: string;
  message: string;
  createdAt: string;
};

type ChatPanelProps = {
  token: string;
  matchId: string;
};

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function ChatPanel({ token, matchId }: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadMessages = useCallback(async () => {
    try {
      const response = await fetch(`${API}/api/chat/${matchId}`);
      if (!response.ok) throw new Error('Could not load chat messages');

      const data = await response.json();
      setMessages(data.chats);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Chat unavailable');
    }
  }, [matchId]);

  useEffect(() => {
    loadMessages();

    const interval = setInterval(loadMessages, 3000);

    return () => clearInterval(interval);
  }, [loadMessages]);

  async function sendMessage(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!message.trim()) return;

    setLoading(true);
    setError('');

    try {
      const response = await fetch(`${API}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          matchId,
          message: message.trim()
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Could not send message');
      }

      setMessage('');
      await loadMessages();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="chat-panel">
      <h2>Fan Zone</h2>
      <p>Share your thoughts with fellow cricket fans!</p>

      <div className="chat-messages" aria-live="polite">
        {messages.length === 0 ? (
          <p>No messages yet. Start the conversation!</p>
        ) : (
          messages.map(chat => (
            <article key={chat._id} className="chat-message">
              <strong>{chat.userName}</strong>
              <p>{chat.message}</p>
              <small>
                {new Date(chat.createdAt).toLocaleTimeString()}
              </small>
            </article>
          ))
        )}
      </div>

      <form onSubmit={sendMessage}>
        <input
          type="text"
          value={message}
          onChange={e => setMessage(e.target.value)}
          placeholder="Write a message..."
          maxLength={300}
          required
        />

        <button type="submit" disabled={loading}>
          {loading ? 'Sending...' : 'Send'}
        </button>
      </form>

      {error && <p role="alert">{error}</p>}
    </section>
  );
}
