import express, { Request, Response } from 'express';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import { verifyToken, requireRole } from '../middleware/auth';
import { setInvite, getInviteByToken, useInvite, createUser, getUserByEmail } from '../db';
import bcrypt from 'bcryptjs';
import { encryptLicense } from '../utils/crypto';
import { createSupabaseUser } from '../auth/supabaseAuth';

const router = express.Router();

router.post('/', verifyToken, requireRole(['admin']), asyncHandler(async (req: Request, res: Response) => {
  const { email, role = 'agent', expiresInDays = 7 } = req.body as any;
  if (!email) throw new AppError('Email required', 400);
  const token = `inv_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
  const expiresAt = new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000).toISOString();
  const invite = await setInvite({ token, email, role, expiresAt });
  res.json({ success: true, invite });
}));

router.get('/:token', asyncHandler(async (req: Request, res: Response) => {
  const { token } = req.params;
  const invite = await getInviteByToken(token);
  if (!invite) throw new AppError('Invite not found', 404);
  res.json({ success: true, invite });
}));

router.post('/accept', asyncHandler(async (req: Request, res: Response) => {
  const { token, firstName, lastName, password, email, licenseNumber } = req.body as any;
  if (!token || !email || !firstName || !lastName || !password || !licenseNumber) throw new AppError('Missing required fields', 400);
  const invite = await getInviteByToken(token);
  if (!invite) throw new AppError('Invalid invite token', 400);
  if (invite.used) throw new AppError('Invite already used', 400);
  if ((invite.email as string).toLowerCase() !== email.toLowerCase()) throw new AppError('Invite email mismatch', 400);
  const existingUser = await getUserByEmail(email);
  if (existingUser) throw new AppError('User already exists with that email', 409);
  const encryptedLicense = encryptLicense(licenseNumber);
  const hashed = bcrypt.hashSync(password, 10);
  // If using Supabase auth, create the user in Supabase
  if (process.env.USE_SUPABASE_AUTH === 'true') {
    try {
      await createSupabaseUser({ email, password, user_metadata: { role: invite.role || 'agent' } });
    } catch (err) {
      console.warn('supabase create user failed', err);
    }
  }
  const user = await createUser({ id: `agent-${Date.now()}`, email, firstName, lastName, password: hashed, role: invite.role || 'agent', licenseEncrypted: encryptedLicense, onboarded: 0 });
  await useInvite(token);
  res.status(201).json({ success: true, user: { id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName, role: user.role } });
}));

export default router;
