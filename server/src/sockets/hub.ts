import { WebSocket, WebSocketServer } from 'ws';
import { Ball } from '../models/Ball';
import { IncomingMessage, Server } from 'http';
import { URL } from 'url';

type ClientState = {
  ws: WebSocket;
  matchId: string;
  replaying: boolean;
  pending: any[];
  lastSentSeq: number;
};

const clients = new Set<ClientState>();

function send(state: ClientState, payload: unknown) {
  if (state.ws.readyState === WebSocket.OPEN) {
    state.ws.send(JSON.stringify(payload));
  }
}

export function publishBall(ball: Record<string, any>) {
  for (const client of clients) {
    if (client.matchId !== ball.matchId) continue;

    if (client.replaying) {
      client.pending.push(ball);
    } else if (ball.seq > client.lastSentSeq) {
      send(client, { type: 'ball', ...ball });
      client.lastSentSeq = ball.seq;
    }
  }
}

export function publishInningsReset(data: {
  matchId: string;
  innings: number;
  nextSeq: number;
}) {
  for (const client of clients) {
    if (client.matchId !== data.matchId) continue;

    send(client, {
      type: 'innings-reset',
      innings: data.innings,
      nextSeq: data.nextSeq
    });

    client.lastSentSeq = data.nextSeq;
  }
}

export function attachWebSocketServer(server: Server) {
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request: IncomingMessage, socket, head) => {
    const url = new URL(
      request.url || '/',
      `http://${request.headers.host}`
    );

    if (url.pathname !== '/ws') {
      return socket.destroy();
    }

    wss.handleUpgrade(request, socket, head, ws =>
      wss.emit('connection', ws, request)
    );
  });

  wss.on('connection', async (ws, request) => {
    const url = new URL(
      request.url || '/',
      `http://${request.headers.host}`
    );

    const matchId = url.searchParams.get('matchId') || 'demo';
    const parsedSince = Number(url.searchParams.get('since') || 0);

    const since =
      Number.isFinite(parsedSince) && parsedSince >= 0
        ? Math.floor(parsedSince)
        : 0;

    const state: ClientState = {
      ws,
      matchId,
      replaying: true,
      pending: [],
      lastSentSeq: since
    };

    clients.add(state);

    try {
      const missed = await Ball.find({
        matchId,
        seq: { $gt: since }
      })
        .sort({ seq: 1 })
        .lean();

      for (const ball of missed) {
        if (ball.seq > state.lastSentSeq) {
          send(state, { type: 'ball', ...ball });
          state.lastSentSeq = ball.seq;
        }
      }

      state.pending.sort((a, b) => a.seq - b.seq);

      for (const ball of state.pending) {
        if (ball.seq > state.lastSentSeq) {
          send(state, { type: 'ball', ...ball });
          state.lastSentSeq = ball.seq;
        }
      }

      state.pending = [];
      state.replaying = false;
    } catch (error) {
      send(state, {
        type: 'error',
        message: 'Could not replay missed balls'
      });

      ws.close(1011, 'Replay failed');
    }

    ws.on('close', () => clients.delete(state));
    ws.on('error', () => clients.delete(state));
  });

  return wss;
}
