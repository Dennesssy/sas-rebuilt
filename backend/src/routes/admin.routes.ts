import express, { Request, Response } from 'express';
import { verifyToken, requireRole } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import { getLeads, getLeadsCount, getLeadsCountByStatus, getLeadsCountByServiceArea, getNewLeadsCountSince, getAgentsCount, getActiveAgentsCount, createAuditLog } from '../db';

const router = express.Router();

router.use(verifyToken);
router.use(requireRole(['admin', 'agent']));

router.get('/overview', asyncHandler(async (req: Request, res: Response) => {
  const totalLeads = (await getLeadsCount()) || 0;
  const totalAgents = (await getAgentsCount()) || 0;
  const activeAgents = (await getActiveAgentsCount()) || 0;
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const newLeads30Days = await getNewLeadsCountSince(since);
  const statusCounts = await getLeadsCountByStatus();
  const serviceCounts = await getLeadsCountByServiceArea();

  res.json({
    success: true,
    metrics: {
      totalLeads,
      newLeads30Days,
      totalAgents,
      activeAgents,
      directoryCap: parseInt(process.env.DIRECTORY_CAP || '2000', 10),
      remainingSlots: Math.max(0, (parseInt(process.env.DIRECTORY_CAP || '2000', 10) - totalAgents)),
    },
    statusCounts,
    serviceCounts,
  });
}));

router.get('/leads', asyncHandler(async (req: Request, res: Response) => {
  const limit = parseInt((req.query.limit as any) || '500', 10) || 500;
  const offset = parseInt((req.query.offset as any) || '0', 10) || 0;
  const leads = await getLeads(limit, offset);
  const normalized = leads.map((l: any) => ({
    id: l.id,
    ContactFirstName: l.firstName,
    ContactLastName: l.lastName,
    ContactEmail: l.email,
    ServiceArea: l.serviceArea,
    Status: l.status,
    createdAt: l.createdAt,
  }));
  res.json({ success: true, leads: normalized });
}));

router.post('/automation/send-lead-sequence', asyncHandler(async (req: Request, res: Response) => {
  const { leadIds } = (req.body as any) || {};
  const workflowId = `wf_${Date.now()}`;
  try {
    const actorId = (req.user as any)?.id || (req.user as any)?.sub || 'unknown';
    await createAuditLog({ actorId, targetUserId: (leadIds && leadIds[0]) || null, action: 'send_lead_sequence', reason: JSON.stringify({ leadIds }) });
  } catch (e) {
    console.warn('Audit log failed', e);
  }
  res.json({ success: true, data: { workflowId, leadIds } });
}));

export default router;
