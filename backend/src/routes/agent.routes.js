import express from 'express';

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    res.json({ ok: true, message: 'Get agents endpoint ready', data: [] });
  } catch (error) {
    next(error);
  }
});

router.post('/register', async (req, res, next) => {
  try {
    const { firstName, lastName, email } = req.body;
    if (!firstName || !lastName || !email) {
      return res.status(400).json({
        ok: false,
        error: { code: 'VALIDATION_ERROR', message: 'Missing required fields' }
      });
    }
    res.status(201).json({ ok: true, message: 'Agent registration endpoint ready' });
  } catch (error) {
    next(error);
  }
});

router.get('/:agentId', async (req, res, next) => {
  try {
    res.json({ ok: true, message: 'Get agent by ID endpoint ready' });
  } catch (error) {
    next(error);
  }
});

export default router;
