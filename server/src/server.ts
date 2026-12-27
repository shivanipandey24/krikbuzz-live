import profileRoutes from './routes/profile';
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import http from 'http';
import bcrypt from 'bcryptjs';
import analyticsRoutes from './routes/analytics';
import winProbabilityRoutes from './routes/winProbability';

import { connectDatabase } from './config/db';
import { User } from './models/User';

import authRoutes from './routes/auth';
import matchRoutes from './routes/matches';
import predictionRoutes from './routes/predictions';
import leaderboardRoutes from './routes/leaderboard';
import chatRoutes from './routes/chat';
import askRoutes from './routes/ask';

import { ensureDemoMatch, startSimulator } from './services/simulator';
import { attachWebSocketServer } from './sockets/hub';

async function bootstrap() {
  if (!process.env.MONGODB_URI || !process.env.JWT_SECRET) {
    throw new Error('MONGODB_URI and JWT_SECRET are required');
  }

  await connectDatabase(process.env.MONGODB_URI);
  await ensureDemoMatch();

  if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    const email = process.env.ADMIN_EMAIL.toLowerCase();

    if (!(await User.exists({ email }))) {
      const passwordHash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12);

      await User.create({
        name: 'Krikbuzz Admin',
        email,
        passwordHash,
        role: 'admin'
      });

      console.log(`Seeded admin account: ${email}`);
    }
  }

  const app = express();

  const allowedOrigins = (process.env.CLIENT_ORIGIN || '')
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean);

  app.use(cors({
  origin: (origin, callback) => {
    if (
      !origin ||
      allowedOrigins.length === 0 ||
      allowedOrigins.includes(origin)
    ) {
      callback(null, true);
    } else {
      console.error(`CORS blocked origin: ${origin}`);
      callback(new Error('Not allowed by CORS'));
    }
  }
}));
  app.use(express.json({ limit: '1mb' }));
  app.use('/api/profile', profileRoutes);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.use('/api/analytics', analyticsRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/matches', matchRoutes);
  app.use('/api/predictions', predictionRoutes);
  app.use('/api/win-probability', winProbabilityRoutes);
  app.use('/api/leaderboard', leaderboardRoutes);
  app.use('/api/chat', chatRoutes);
  app.use('/api/ask', askRoutes);
  

  app.use((error: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error(error);
    res.status(500).json({ message: 'Internal server error' });
  });

  const server = http.createServer(app);

  attachWebSocketServer(server);

  const port = Number(process.env.PORT || 5000);

  server.listen(port, '0.0.0.0', () => {
    console.log(`Krikbuzz API listening on http://localhost:${port}`);
  });

  startSimulator();
}

bootstrap().catch(error => {
  console.error('Startup failed:', error);
  process.exit(1);
});

