import { Router } from 'express';
import { mongoHealth } from '../config/database.js';

export const healthRouter = Router();

healthRouter.get('/', (req, res) => {
  res.json({
    ok: true,
    service: 'voyage-backend',
    time: new Date().toISOString(),
    mongo: mongoHealth()
  });
});

