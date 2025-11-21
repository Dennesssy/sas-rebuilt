// Re-export TypeScript implementation for backward compatibility
export * from './auth';
export { default } from './auth';

// POST /api/auth/register
router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const { email, password, firstName, lastName } = req.body;
    const { inviteToken, licenseNumber } = req.body;

    if (!email || !password || !firstName || !lastName) {
      throw new AppError('Missing required fields', 400);
    }

    const existing = await getUserByEmail(email);
    if (existing) {
      throw new AppError('User already exists', 409);
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = {
      id: Math.random().toString(36).substr(2, 9),
      email,
      firstName,
      lastName,
      password: hashedPassword,
      role: 'user',
      createdAt: new Date().toISOString(),
    };

    // If inviteToken is provided, validate and assign role and store license (if provided)
    if (inviteToken) {
      const invite = await getInviteByToken(inviteToken);
      if (!invite) throw new AppError('Invalid invite token', 400);
      if (invite.used) throw new AppError('Invite already used', 400);
      if (invite.email.toLowerCase() !== email.toLowerCase()) throw new AppError('Invite email mismatch', 400);
      user.role = invite.role || user.role;
      const encryptedLicense = licenseNumber ? encryptLicense(licenseNumber) : '';
      await createUser({ id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName, password: user.password, role: user.role, licenseEncrypted: encryptedLicense, onboarded: 0 });
      await useInvite(inviteToken);
    } else {
      await createUser({ id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName, password: user.password, role: user.role });
    }

    const token = createToken({
      sub: user.id,
      email: user.email,
      role: user.role,
    });

    res.status(201).json({
      success: true,
      token,
      user: { id: user.id, email: user.email, firstName: user.firstName, role: user.role },
    });
  })
);

// POST /api/auth/login
router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
      throw new AppError('Email and password required', 400);
    }

    const user = await getUserByEmail(email);
    if (!user || !(await bcrypt.compare(password, user.password || ''))) {
      throw new AppError('Invalid credentials', 401);
    }

    const token = createToken({
      sub: user.id,
      email: user.email,
      role: user.role,
    });
    // Optionally set a secure httpOnly cookie for the token (refresh-like behavior)
    if (process.env.USE_REFRESH_COOKIE === 'true' || process.env.NODE_ENV === 'production') {
      const cookieOptions = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', maxAge: 7 * 24 * 60 * 60 * 1000 };
      res.cookie('sas_refresh', token, cookieOptions);
    }

    res.json({
      success: true,
      token,
      user: { id: user.id, email: user.email, firstName: user.firstName, role: user.role },
    });
  })
);

// GET /api/auth/me
router.get(
  '/me',
  verifyToken,
  asyncHandler(async (req, res) => {
    const user = await getUserById(req.user?.sub);
    const globalFeatures = await getSetting('global_features');
    const userFeatures = user.features ? JSON.parse(user.features) : {};
    const mergedFeatures = { ...(globalFeatures || {}), ...(userFeatures || {}) };
    // Do not return password or licenseEncrypted in public payload; include only boolean flags
    const safeUser = { id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName, role: user.role, onboarded: !!user.onboarded, features: mergedFeatures, createdAt: user.createdAt };
    res.json({
      success: true,
      user: safeUser || req.user,
    });
  })
);

// default export kept via re-export above
