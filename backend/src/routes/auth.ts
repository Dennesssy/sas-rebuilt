import express, { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { createToken, verifyToken } from '../middleware/auth';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import { createUser, getUserByEmail, getUserById, getSetting, setInvite, useInvite, getInviteByToken } from '../db';
import { encryptLicense, decryptLicense } from '../utils/crypto';

const router = express.Router();

async function ensureSeedAdmin() {
  if (process.env.SEED_ADMIN_EMAIL && process.env.SEED_ADMIN_PASSWORD) {
    const seedEmail = process.env.SEED_ADMIN_EMAIL;
    const seedPw = process.env.SEED_ADMIN_PASSWORD;
    const existing = await getUserByEmail(seedEmail);
    if (!existing) {
      const hashedPassword = bcrypt.hashSync(seedPw, 10);
      await createUser({ id: 'seed-admin', email: seedEmail, firstName: 'Seed', lastName: 'Admin', password: hashedPassword, role: 'admin' });
      console.log('[seed] admin user created', seedEmail);
    }
  }
}

ensureSeedAdmin().catch((e) => console.warn('[seed] admin seeding failed', e));

router.post('/register', asyncHandler(async (req: Request, res: Response) => {
  const { email, password, firstName, lastName } = req.body as any;
  const { inviteToken, licenseNumber } = req.body as any;

  if (!email || !password || !firstName || !lastName) throw new AppError('Missing required fields', 400);
  const existing = await getUserByEmail(email);
  if (existing) throw new AppError('User already exists', 409);
  const hashedPassword = await bcrypt.hash(password, 10);
  const user = { id: Math.random().toString(36).substr(2, 9), email, firstName, lastName, password: hashedPassword, role: 'user', createdAt: new Date().toISOString() } as any;
  if (inviteToken) {
    const invite = await getInviteByToken(inviteToken as string);
    if (!invite) throw new AppError('Invalid invite token', 400);
    if (invite.used) throw new AppError('Invite already used', 400);
    if ((invite.email as string).toLowerCase() !== email.toLowerCase()) throw new AppError('Invite email mismatch', 400);
    user.role = invite.role || user.role;
    const encryptedLicense = licenseNumber ? encryptLicense(licenseNumber) : '';
    await createUser({ id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName, password: user.password, role: user.role, licenseEncrypted: encryptedLicense, onboarded: 0 });
    await useInvite(inviteToken as string);
  } else {
    if (process.env.USE_SUPABASE_AUTH === 'true') {
      try {
        const { createSupabaseUser } = await import('../auth/supabaseAuth');
        await createSupabaseUser({ email: user.email, password: req.body.password, user_metadata: { role: user.role } });
      } catch (e) {
        console.warn('Supabase create user failed', e);
      }
    }
    await createUser({ id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName, password: user.password, role: user.role });
  }
  const token = createToken({ sub: user.id, email: user.email, role: user.role });
  res.status(201).json({ success: true, token, user: { id: user.id, email: user.email, firstName: user.firstName, role: user.role } });
}));

router.post('/login', asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body as any;
  if (!email || !password) throw new AppError('Email and password required', 400);
  const user = await getUserByEmail(email);
  if (!user || !(await bcrypt.compare(password, user.password || ''))) throw new AppError('Invalid credentials', 401);
  const token = createToken({ sub: user.id, email: user.email, role: user.role });
  if (process.env.USE_REFRESH_COOKIE === 'true' || process.env.NODE_ENV === 'production') {
    const cookieOptions = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', maxAge: 7 * 24 * 60 * 60 * 1000 };
    res.cookie('sas_refresh', token, cookieOptions);
  }
  res.json({ success: true, token, user: { id: user.id, email: user.email, firstName: user.firstName, role: user.role } });
}));

// Exchange Supabase access token: client posts their supabase access token and server validates and sets cookie
router.post('/supabase-exchange', asyncHandler(async (req: Request, res: Response) => {
  const { accessToken } = req.body as any;
  if (!accessToken) throw new AppError('accessToken required', 400);
  if (process.env.USE_SUPABASE_AUTH !== 'true') throw new AppError('supabase auth not enabled', 400);
  const { verifyAccessToken } = await import('../auth/supabaseAuth');
  const user = await verifyAccessToken(accessToken);
  if (!user) throw new AppError('Invalid token', 401);
  // set httpOnly cookie for future requests
  const cookieOptions = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', maxAge: 7 * 24 * 60 * 60 * 1000 };
  res.cookie('sas_refresh', accessToken, cookieOptions);
  res.json({ success: true, user: { id: user.id, email: user.email, role: user.user_metadata?.role || 'user' } });
}));

router.get('/me', verifyToken, asyncHandler(async (req: Request, res: Response) => {
  const userId = (req.user as any)?.sub || (req.user as any)?.id;
  const user = await getUserById(userId);
  const globalFeatures = await getSetting('global_features');
  const userFeatures = user.features ? JSON.parse(user.features) : {};
  const mergedFeatures = { ...(globalFeatures || {}), ...(userFeatures || {}) };
  const safeUser = { id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName, role: user.role, onboarded: !!user.onboarded, features: mergedFeatures, createdAt: user.createdAt } as any;
  res.json({ success: true, user: safeUser || req.user });
}));

export default router;
