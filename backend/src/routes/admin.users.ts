import express, { Request, Response, NextFunction } from 'express';
import { verifyToken, requireRole } from '../middleware/auth';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import { updateUserFeatures, getUserById, setSetting, getSetting, setOnboarded, createAuditLog } from '../db';
import { decryptLicense } from '../utils/crypto';

const router = express.Router();

router.use(verifyToken);
router.use(requireRole(['admin']));

router.put('/:id/features', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { features } = req.body as any;
  if (!features || typeof features !== 'object') throw new AppError('features must be an object', 400);
  await updateUserFeatures(id, features);
  const user = await getUserById(id);
  res.json({ success: true, user: { id: user.id, email: user.email, features: user.features ? JSON.parse(user.features) : null } });
}));

router.get('/:id/features', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const user = await getUserById(id);
  if (!user) throw new AppError('User not found', 404);
  res.json({ success: true, features: user.features ? JSON.parse(user.features) : null });
}));

router.get('/features', asyncHandler(async (req: Request, res: Response) => {
  const features = await getSetting('global_features');
  res.json({ success: true, features });
}));

router.put('/features', asyncHandler(async (req: Request, res: Response) => {
  const { features } = req.body as any;
  if (!features || typeof features !== 'object') throw new AppError('features must be an object', 400);
  await setSetting('global_features', features);
  res.json({ success: true, features });
}));

router.put('/:id/onboarded', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { onboarded } = req.body as any;
  if (typeof onboarded !== 'boolean') throw new AppError('onboarded must be boolean', 400);
  await setOnboarded(id, onboarded);
  const user = await getUserById(id);
  res.json({ success: true, user: { id: user.id, email: user.email, onboarded: !!user.onboarded } });
}));

// Admin-only: return decrypted license (if enabled), with audit logging
router.get('/:id/details', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const adminUser = req.user as any;
  const adminAuditEnabled = await getSetting('admin_audit_enabled');
  const user = await getUserById(id);
  if (!user) throw new AppError('User not found', 404);
  const response: any = { id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName, onboarded: !!user.onboarded, features: user.features ? (typeof user.features === 'string' ? JSON.parse(user.features) : user.features) : null };
  if (adminAuditEnabled) {
    const reason = req.query.reason as string | undefined;
    if (!reason) throw new AppError('reason query parameter is required to access sensitive data', 400);
    const decrypted = user.licenseEncrypted ? decryptLicense(user.licenseEncrypted) : null;
    response.license = decrypted || null;
    await createAuditLog({ actorId: adminUser.id || adminUser.sub || adminUser.email, targetUserId: id, action: 'view_license', reason, ipAddress: req.ip || null });
  } else {
    response.licenseMasked = user.licenseEncrypted ? 'REDACTED' : null;
  }
  res.json({ success: true, user: response });
}));

export default router;
