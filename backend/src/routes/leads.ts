import express, { Request, Response, NextFunction } from 'express';
import { createLead } from '../db';

const router = express.Router();

router.post('/capture', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, device } = req.body as any;
    if (!email) return res.status(400).json({ ok: false, error: { code: 'VALIDATION_ERROR', message: 'Email is required' } });
    // create lead here (optional)
    res.json({ ok: true, message: 'Lead capture endpoint ready' });
  } catch (error) {
    next(error as any);
  }
});

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.json({ ok: true, message: 'Get leads endpoint ready', data: [] });
  } catch (error) {
    next(error as any);
  }
});

export default router;
