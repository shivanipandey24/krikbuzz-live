# Krikbuzz Live

A real-time cricket match centre built with React, Express, MongoDB and WebSockets.

## Prerequisites
- Node.js 20+
- MongoDB running locally or a MongoDB Atlas connection string

## Run locally

### 1. Backend
```bash
cd server
npm install
cp .env.example .env
# Edit .env with your MongoDB URI and a long JWT secret
npm run dev
```
The API runs on `http://localhost:5000`. Health check: `GET /api/health`.

### 2. Frontend
In a second terminal:
```bash
cd client
npm install
npm run dev
```
Open `http://localhost:5173`.

## Day 1 API contract
- `GET /api/health` → `{ "status": "ok" }`
- `POST /api/auth/signup` → `{ token, user }`
- `POST /api/auth/login` → `{ token, user }`
- `GET /api/matches` → `{ matches: [...] }`
- `GET /api/matches/demo/balls?since=0` → `{ balls: [...] }`
- `POST /api/matches/:id/simulate` → admin-only manual ball simulation
- WebSocket: `ws://localhost:5000/ws?matchId=demo&since=0`

The demo simulator stores a ball approximately every three seconds. Each ball has an increasing per-match `seq`. On WebSocket connection, the server first replays stored balls after `since`, then flushes balls generated while replay was in progress, in sequence order.

## Admin account
If `ADMIN_EMAIL` and `ADMIN_PASSWORD` are set before first startup, an admin account is created if it does not already exist. Public signup always creates a `fan` account.

## Notes
This is the Day 1 foundation. Predictions, chat, AI features, automated tests, production hardening and multi-instance Redis fan-out are planned for subsequent phases. Do not use the sample admin password in production.
