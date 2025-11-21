import dotenv from 'dotenv';
import * as sqliteAdapter from './db.sqlite';
import * as supabaseAdapter from './db.supabase';

dotenv.config();

const provider = process.env.DB_PROVIDER || (process.env.SUPABASE_URL ? 'supabase' : 'sqlite');
const adapter: any = provider === 'supabase' ? supabaseAdapter : sqliteAdapter;

const wrap = (fn: any) => async (...args: any[]) => {
  const res = fn(...args);
  return Promise.resolve(res);
};

export const createLead = wrap(adapter.createLead);
export const getLeadById = wrap(adapter.getLeadById);
export const getLeads = wrap(adapter.getLeads);
export const getLeadsCount = wrap(adapter.getLeadsCount);
export const getLeadsCountByStatus = wrap(adapter.getLeadsCountByStatus);
export const getLeadsCountByServiceArea = wrap(adapter.getLeadsCountByServiceArea);
export const getNewLeadsCountSince = wrap(adapter.getNewLeadsCountSince);
export const createUser = wrap(adapter.createUser);
export const getUserByEmail = wrap(adapter.getUserByEmail);
export const getUserById = wrap(adapter.getUserById);
export const getAgentsCount = wrap(adapter.getAgentsCount || (() => 0));
export const getActiveAgentsCount = wrap(adapter.getActiveAgentsCount || (() => 0));
export const setInvite = wrap(adapter.setInvite || (() => null));
export const getInviteByToken = wrap(adapter.getInviteByToken || (() => null));
export const useInvite = wrap(adapter.useInvite || (() => null));
export const updateUserFeatures = wrap(adapter.updateUserFeatures || (() => null));
export const setSetting = wrap(adapter.setSetting || (() => null));
export const getSetting = wrap(adapter.getSetting || (() => null));
export const setOnboarded = wrap(adapter.setOnboarded || (() => null));
export const createAuditLog = wrap(adapter.createAuditLog || (() => null));

export default adapter;
