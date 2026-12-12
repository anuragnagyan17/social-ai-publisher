import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.routes';
import contentRoutes from './routes/content.routes';
import postRoutes from './routes/post.routes';
import { errorHandler } from './middleware/error.middleware';

const app = express();

app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
  }),
);
app.use(express.json());

app.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'backend',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/content', contentRoutes);
app.use('/api/posts', postRoutes);

app.use(errorHandler);

export default app;
