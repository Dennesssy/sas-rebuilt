// Re-export TypeScript implementation for compatibility
export * from './invites';
export { default } from './invites';

// POST /api/invites - admin only create invite
router.post(
  '/',
  verifyToken,
  requireRole(['admin']),
  asyncHandler(async (req, res) => {
    const { email, role = 'agent', expiresInDays = 7 } = req.body;
    if (!email) throw new AppError('Email required', 400);
    const token = `inv_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const expiresAt = new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000).toISOString();
    const invite = await setInvite({ token, email, role, expiresAt });
    res.json({ success: true, invite });
  })
);

// GET /api/invites/:token - view invite
router.get('/:token', asyncHandler(async (req, res) => {
  const { token } = req.params;
  const invite = await getInviteByToken(token);
  if (!invite) throw new AppError('Invite not found', 404);
  res.json({ success: true, invite });
}));

// POST /api/invites/accept - public
router.post('/accept', asyncHandler(async (req, res) => {
  const { token, firstName, lastName, password, email, licenseNumber } = req.body;
  if (!token || !email || !firstName || !lastName || !password || !licenseNumber) {
    throw new AppError('Missing required fields', 400);
  }
  const invite = await getInviteByToken(token);
  if (!invite) throw new AppError('Invalid invite token', 400);
  if (invite.used) throw new AppError('Invite already used', 400);
  if (invite.email.toLowerCase() !== email.toLowerCase()) throw new AppError('Invite email mismatch', 400);
  const existingUser = await getUserByEmail(email);
  if (existingUser) throw new AppError('User already exists with that email', 409);
  const encryptedLicense = encryptLicense(licenseNumber);
  const hashed = bcrypt.hashSync(password, 10);
  const user = await createUser({ id: `agent-${Date.now()}`, email, firstName, lastName, password: hashed, role: invite.role || 'agent', licenseEncrypted: encryptedLicense, onboarded: 0 });
  await useInvite(token);
  res.status(201).json({ success: true, user: { id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName, role: user.role } });
}));

export default router;
