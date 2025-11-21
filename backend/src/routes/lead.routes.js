import express from 'express';

const router = express.Router();

router.post('/capture', async (req, res, next) => {
  try {
    const { email, device } = req.body;
    if (!email) {
      return res.status(400).json({
        ok: false,
        error: { code: 'VALIDATION_ERROR', message: 'Email is required' }
      });
    }
    res.json({ ok: true, message: 'Lead capture endpoint ready' });
  } catch (error) {
    next(error);
  }
});

router.get('/', async (req, res, next) => {
  try {
    res.json({ ok: true, message: 'Get leads endpoint ready', data: [] });
  } catch (error) {
    next(error);
  }
});

export default router;
