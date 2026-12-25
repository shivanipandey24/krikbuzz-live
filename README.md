# Krikbuzz Live

A real-time cricket match centre built with React, TypeScript, Express, MongoDB and WebSockets. Krikbuzz Live combines simulated live cricket updates with interactive fan features and a prediction points system.

## Features

- **Live Match Dashboard:** Real-time match score and ball-by-ball commentary.
- **WebSocket Updates:** Live delivery updates streamed from the backend.
- **Match Simulation:** Automated cricket match simulation with innings transitions.
- **User Authentication:** Fan registration and login using JWT authentication.
- **Run Predictions:** Predict the runs scored in an upcoming over.
- **Prediction Scoring:** Earn points based on prediction accuracy.
- **Leaderboard:** Compare player points, wins and accuracy.
- **Prediction History:** Track previous predictions and their results.
- **Fan Chat:** Interactive fan discussion section.
- **Ask Match:** Match-related question and answer section.
- **Player Profile:** View account details, performance statistics and recent predictions.

## Prediction Scoring Rules

Points are awarded based on the difference between predicted runs and actual runs in an over.

| Prediction accuracy | Points |
|---|---:|
| Exact prediction | 10 |
| Difference of 1 run | 5 |
| Difference of 2 runs | 3 |
| Difference of 3 or more runs | 0 |

## Technology Stack

### Frontend
- React
- TypeScript
- Vite
- CSS

### Backend
- Node.js
- Express
- TypeScript
- MongoDB and Mongoose
- WebSockets
- JWT authentication

## Prerequisites

- Node.js 20+
- MongoDB running locally or a MongoDB Atlas connection string

## Run Locally

### 1. Clone the repository

```bash
git clone https://github.com/shivanipandey24/krikbuzz-live.git
cd krikbuzz-live
```

### 2. Configure the backend

```bash
cd server
npm install
```

Create your environment file:

```bash
cp .env.example .env
```

On Windows PowerShell, you can use:

```powershell
Copy-Item .env.example .env
```

Edit `.env` and provide the required configuration values, including your MongoDB connection string and JWT secret.

Start the backend:

```bash
npm run dev
```

The API runs at:

`http://localhost:5000`

Health check:

`http://localhost:5000/api/health`

### 3. Start the frontend

Open a second terminal:

```bash
cd client
npm install
npm run dev
```

Open:

`http://localhost:5173`

## Testing and Build

### Backend

From the `server` directory:

```bash
npm run typecheck
npm run build
npx tsx src/tests/scoring.test.ts
```

### Frontend

From the `client` directory:

```bash
npm run build
```

## Admin Account

If `ADMIN_EMAIL` and `ADMIN_PASSWORD` are configured before first startup, an admin account is created if it does not already exist. Public signup always creates a fan account.

Do not use sample or weak credentials in production.

## Project Notes

- The current live match uses a simulated cricket feed.
- The simulator generates deliveries approximately every three seconds.
- Match data and prediction records are stored in MongoDB.
- WebSocket connections receive live match updates.
- Real external cricket data integration can be added as a future enhancement.

## Security

- Never commit `.env` files, database credentials or JWT secrets.
- Use `.env.example` as a configuration template.
- Keep production credentials private.

---

Built as a student project.
