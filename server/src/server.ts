import chatRoutes from './routes/chat';
import leaderboardRoutes from './routes/leaderboard';
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import http from 'http';
import bcrypt from 'bcryptjs';
import askRoutes from './routes/ask';

import { connectDatabase } from './config/db';
import { User } from './models/User';

import authRoutes from './routes/auth';
import matchRoutes from './routes/matches';
import predictionRoutes from './routes/predictions';

import { ensureDemoMatch, startSimulator } from './services/simulator';
import { attachWebSocketServer } from './sockets/hub';

async function bootstrap() {
  if (!process.env.MONGODB_URI || !process.env.JWT_SECRET) {
    throw new Error('MONGODB_URI and JWT_SECRET are required');
  }

  // Connect to MongoDB
  await connectDatabase(process.env.MONGODB_URI);

  // Ensure demo match exists
  await ensureDemoMatch();

  // Seed admin account if it doesn't already exist
  if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    const email = process.env.ADMIN_EMAIL.toLowerCase();

    if (!(await User.exists({ email }))) {
      const passwordHash = await bcrypt.hash(
        process.env.ADMIN_PASSWORD,
        12
      );

      await User.create({
        name: 'Krikbuzz Admin',
        email,
        passwordHash,
        role: 'admin'
      });

      console.log(`Seeded admin account: ${email}`);
    }
  }

  // Initialize Express
  const app = express();

  // Middleware must execute before API routes
  app.use(
    cors({
      origin: process.env.CLIENT_ORIGIN?.split(',') || true
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use('/api/chat', chatRoutes);
  app.use('/api/leaderboard', leaderboardRoutes);
 

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // API routes
  app.use('/api/auth', authRoutes);
  app.use('/api/matches', matchRoutes);
  app.use('/api/predictions', predictionRoutes);
  app.use('/api/ask', askRoutes);

  // Global error handler
  app.use(
    (
      error: any,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      console.error(error);

      res.status(500).json({
        message: 'Internal server error'
      });
    }
  );

  // Create HTTP server
  const server = http.createServer(app);

  // Attach WebSocket server
  attachWebSocketServer(server);

  const port = Number(process.env.PORT || 5000);

  server.listen(port, () => {
    console.log(`Krikbuzz API listening on http://localhost:${port}`);
  });

  // Start live match simulator
  startSimulator();
}

bootstrap().catch(error => {
  console.error('Startup failed:', error);
  process.exit(1);
});
