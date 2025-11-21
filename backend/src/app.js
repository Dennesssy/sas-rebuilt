import express from 'express';
import cors from 'cors';
import { constants } from './config/constants.js';
import { errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/auth.routes.js';
import agentRoutes from './routes/agent.routes.js';
import leadRoutes from './routes/lead.routes.js';

export const createApp = () => {
  const app = express();

  // Middleware
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  
  app.use(cors({
    origin: constants.ALLOWED_ORIGINS,
    credentials: true
  }));

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({
      ok: true,
      status: 'healthy',
      timestamp: new Date().toISOString(),
      environment: constants.NODE_ENV
    });
  });

  // Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/agents', agentRoutes);
  app.use('/api/leads', leadRoutes);

  // 404 handler
  app.use((req, res) => {
    res.status(404).json({
      ok: false,
      error: { code: 'NOT_FOUND', message: 'Endpoint not found' }
    });
  });

  // Error handler (must be last)
  app.use(errorHandler);

  return app;
};
