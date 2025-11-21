import express from 'express';
import bcrypt from 'bcryptjs';
import db from '../db';
import { createToken } from '../middleware/auth.js';

const router = express.Router();

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({
        ok: false,
        error: { code: 'VALIDATION_ERROR', message: 'Email and password required' }
      });
    }
    const user = db.getUserPrivateByEmail(email);
    if (!user) {
      return res.status(401).json({ ok: false, error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' } });
    }
    const isValid = bcrypt.compareSync(password, user.passwordHash);
    if (!isValid) {
      return res.status(401).json({ ok: false, error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' } });
    }
    const token = createToken({ id: user.id, email: user.email, role: user.role });
    res.json({ ok: true, token, user: { id: user.id, email: user.email, role: user.role } });
  } catch (error) {
    next(error);
  }
});

router.post('/logout', (req, res) => {
  res.json({ ok: true, message: 'Logout endpoint ready' });
});

router.get('/me', (req, res) => {
  res.json({ ok: true, message: 'Get current user endpoint ready' });
});

export default router;
