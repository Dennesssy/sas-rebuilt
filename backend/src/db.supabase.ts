import { createClient, SupabaseClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

let supabase: SupabaseClient | null = null;
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.warn('[supabase] SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY missing - supabase client will not be initialized');
} else {
  supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
    global: { headers: { 'x-application-name': 'sas-backend' } }
  });
}

export const createLead = async ({ id, email, firstName, lastName, phone, serviceArea, signature, status }: any) => {
  if (!supabase) throw new Error('Supabase is not configured');
  const lead = {
    id: id || `ld_${Math.random().toString(36).substr(2, 9)}`,
    email,
    firstName: firstName || '',
    lastName: lastName || '',
    phone: phone || '',
    serviceArea: serviceArea || '',
    signature: signature || '',
    status: status || 'pending_verification',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  const { data, error } = await supabase.from('leads').insert([lead]).select().limit(1).single();
  if (error) throw error;
  return data;
};

export const getLeadById = async (id: string) => {
  if (!supabase) throw new Error('Supabase is not configured');
  const { data, error } = await supabase.from('leads').select('*').eq('id', id).single();
  if (error && (error as any).code !== 'PGRST116') throw error; // single record error
  return data;
};

export const getLeads = async (limit = 500, offset = 0) => {
  if (!supabase) throw new Error('Supabase is not configured');
  const { data, error } = await supabase.from('leads').select('*').order('createdAt', { ascending: false }).range(offset, offset + limit - 1);
  if (error) throw error;
  return data;
};

export const getLeadsCount = async () => {
  if (!supabase) throw new Error('Supabase is not configured');
  const { count, error } = await supabase.from('leads').select('id', { count: 'exact' });
  if (error) throw error;
  return count || 0;
};

export const getLeadsCountByStatus = async () => {
  if (!supabase) throw new Error('Supabase is not configured');
  const { data, error } = await supabase.from('leads').select('status');
  if (error) throw error;
  const map: Record<string, number> = {};
  (data || []).forEach((r: any) => {
    const s = r.status || 'unknown';
    map[s] = (map[s] || 0) + 1;
  });
  return Object.entries(map).map(([status, count]) => ({ status, count }));
};

export const getLeadsCountByServiceArea = async () => {
  if (!supabase) throw new Error('Supabase is not configured');
  const { data, error } = await supabase.from('leads').select('serviceArea');
  if (error) throw error;
  const map: Record<string, number> = {};
  (data || []).forEach((r: any) => {
    const s = r.serviceArea || 'unknown';
    map[s] = (map[s] || 0) + 1;
  });
  return Object.entries(map).map(([serviceArea, count]) => ({ serviceArea, count }));
};

export const getNewLeadsCountSince = async (isoDate: string) => {
  if (!supabase) throw new Error('Supabase is not configured');
  const { count, error } = await supabase.from('leads').select('id', { count: 'exact' }).gte('createdAt', isoDate);
  if (error) throw error;
  return count || 0;
};

export const createUser = async ({ id, email, firstName, lastName, password, role = 'user' }: any) => {
  if (!supabase) throw new Error('Supabase is not configured');
  const userId = id || `u_${Math.random().toString(36).substr(2, 9)}`;
  const cap = parseInt(process.env.DIRECTORY_CAP || '2000', 10);
  if (role === 'agent') {
    const { count, error } = await supabase.from('users').select('id', { count: 'exact' }).eq('role', 'agent');
    if (error) throw error;
    if ((count || 0) >= cap) {
      const err: any = new Error(`Directory capacity reached (${cap})`);
      err.statusCode = 403;
      throw err;
    }
  }
  const user = { id: userId, email, firstName: firstName || '', lastName: lastName || '', password: password || '', licenseEncrypted: '', onboarded: false, features: null, role, createdAt: new Date().toISOString() };
  const { data, error } = await supabase.from('users').insert([user]).select().limit(1).single();
  if (error) throw error;
  return data;
};

export const getUserByEmail = async (email: string) => {
  if (!supabase) throw new Error('Supabase is not configured');
  const { data, error } = await supabase.from('users').select('id, email, firstName, lastName, password, licenseEncrypted, onboarded, features, role, createdAt').eq('email', email).single();
  if (error && (error as any).code !== 'PGRST116') throw error;
  return data;
};

export const getUserById = async (id: string) => {
  if (!supabase) throw new Error('Supabase is not configured');
  const { data, error } = await supabase.from('users').select('id, email, firstName, lastName, licenseEncrypted, onboarded, features, role, createdAt').eq('id', id).single();
  if (error && (error as any).code !== 'PGRST116') throw error;
  return data;
};

export const getAgentsCount = async () => {
  if (!supabase) throw new Error('Supabase is not configured');
  const { count, error } = await supabase.from('users').select('id', { count: 'exact' }).eq('role', 'agent');
  if (error) throw error;
  return count || 0;
};

export const getActiveAgentsCount = async () => {
  if (!supabase) throw new Error('Supabase is not configured');
  const { count, error } = await supabase.from('users').select('id', { count: 'exact' }).eq('role', 'agent').eq('onboarded', true);
  if (error) throw error;
  return count || 0;
};

export const setOnboarded = async (id: string, onboarded: boolean) => {
  if (!supabase) throw new Error('Supabase is not configured');
  const { data, error } = await supabase.from('users').update({ onboarded: !!onboarded }).eq('id', id).select().single();
  if (error) throw error;
  return data;
};

export default supabase;

export const updateUserFeatures = async (id: string, features: any) => {
  if (!supabase) throw new Error('Supabase is not configured');
  const { error } = await supabase.from('users').update({ features }).eq('id', id);
  if (error) throw error;
  return true;
};

export const setInvite = async ({ token, email, role = 'agent', expiresAt }: any) => {
  if (!supabase) throw new Error('Supabase is not configured');
  const item = { token, email, role, expiresAt: expiresAt || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), used: false, createdAt: new Date().toISOString() };
  const { data, error } = await supabase.from('invites').upsert([item]).select().single();
  if (error) throw error;
  return data;
};

export const getInviteByToken = async (token: string) => {
  if (!supabase) throw new Error('Supabase is not configured');
  const { data, error } = await supabase.from('invites').select('*').eq('token', token).single();
  if (error && (error as any).code !== 'PGRST116') throw error;
  return data;
};

export const useInvite = async (token: string) => {
  if (!supabase) throw new Error('Supabase is not configured');
  const { data, error } = await supabase.from('invites').update({ used: true }).eq('token', token).limit(1).single();
  if (error) throw error;
  return data;
};

export const setSetting = async (key: string, value: any) => {
  if (!supabase) throw new Error('Supabase is not configured');
  const { data, error } = await supabase.from('settings').upsert([{ key, value: JSON.stringify(value) }]).select().single();
  if (error) throw error;
  return data;
};

export const getSetting = async (key: string) => {
  if (!supabase) throw new Error('Supabase is not configured');
  const { data, error } = await supabase.from('settings').select('value').eq('key', key).single();
  if (error && (error as any).code !== 'PGRST116') throw error;
  return data ? JSON.parse(data.value) : null;
};

export const createAuditLog = async ({ id, actorId, targetUserId, action, reason = null, ipAddress = null }: any) => {
  if (!supabase) throw new Error('Supabase is not configured');
  const payload = { id: id || `al_${Math.random().toString(36).substr(2, 9)}`, actor_id: actorId, target_user_id: targetUserId, action, reason, ip_address: ipAddress, createdAt: new Date().toISOString() };
  const { data, error } = await supabase.from('audit_logs').insert([payload]).select().single();
  if (error) throw error;
  return data;
};
