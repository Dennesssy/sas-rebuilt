// Re-export the TypeScript implementation for compatibility and single source of truth
export * from './admin.users';
export { default } from './admin.users';

// Update features for a user
router.put('/:id/features', asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { features } = req.body;
  if (!features || typeof features !== 'object') throw new AppError('features must be an object', 400);
  await updateUserFeatures(id, features);
  const user = await getUserById(id);
  res.json({ success: true, user: { id: user.id, email: user.email, features: user.features ? JSON.parse(user.features) : null } });
}));

// Admin-only: return decrypted license (if enabled), with audit logging
router.get('/:id/details', asyncHandler(async (req, res) => {
  const { id } = req.params;
  const adminUser = req.user;
  const adminAuditEnabled = await getSetting('admin_audit_enabled');
  const user = await getUserById(id);
  if (!user) throw new AppError('User not found', 404);

  // Prepare response
  const response = { id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName, onboarded: !!user.onboarded, features: user.features ? (typeof user.features === 'string' ? JSON.parse(user.features) : user.features) : null };

  // Only include decrypted license if admin audit is enabled
  if (adminAuditEnabled) {
    const reason = req.query.reason;
    if (!reason) throw new AppError('reason query parameter is required to access sensitive data', 400);
    const decrypted = user.licenseEncrypted ? decryptLicense(user.licenseEncrypted) : null;
    response.license = decrypted || null;
    // Log the admin access
    await createAuditLog({ actorId: adminUser.id || adminUser.sub || adminUser.email, targetUserId: id, action: 'view_license', reason, ipAddress: req.ip || null });
  } else {
    // Masked license placeholder
    response.licenseMasked = user.licenseEncrypted ? 'REDACTED' : null;
  }
  res.json({ success: true, user: response });
}));

router.get('/:id/features', asyncHandler(async (req, res) => {
  const { id } = req.params;
  const user = await getUserById(id);
  if (!user) throw new AppError('User not found', 404);
  res.json({ success: true, features: user.features ? JSON.parse(user.features) : null });
}));

// Global features (single object) - admin only
router.get('/features', asyncHandler(async (req, res) => {
  const features = await getSetting('global_features');
  res.json({ success: true, features });
}));

router.put('/features', asyncHandler(async (req, res) => {
  const { features } = req.body;
  if (!features || typeof features !== 'object') throw new AppError('features must be an object', 400);
  await setSetting('global_features', features);
  res.json({ success: true, features });
}));

// Set onboarded status for a user (admin only)
router.put('/:id/onboarded', asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { onboarded } = req.body;
  if (typeof onboarded !== 'boolean') throw new AppError('onboarded must be boolean', 400);
  // Update directly via DB adapter; we'll use updateUserFeatures if we store as features, but faster direct SQL
  await setOnboarded(id, onboarded);
  const user = await getUserById(id);
  res.json({ success: true, user: { id: user.id, email: user.email, onboarded: !!user.onboarded } });
}));

// default export kept for compatibility (re-exported above)

