import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

let supabase = null;
if (SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY) {
  supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
} else {
  console.warn('[supabaseAuth] supabase env vars not set');
}

export async function verifyAccessToken(accessToken) {
  if (!supabase) throw new Error('Supabase is not configured');
  if (!accessToken) return null;
  try {
    // Test-mode: accept a special token and return a fake user for CI
    if (process.env.SUPABASE_TEST_MODE === 'true') {
      if (accessToken === 'test-supabase-token') {
        return { id: 'test-admin-id', email: 'admin@test.local', user_metadata: { role: 'admin' } };
      }
    }
    const { data, error } = await supabase.auth.getUser(accessToken);
    if (error) throw error;
    return data.user || null;
  } catch (err) {
    console.warn('verifyAccessToken failed', err.message || err);
    return null;
  }
}

export async function createSupabaseUser({ email, password, user_metadata = {} }) {
  if (!supabase) throw new Error('Supabase is not configured');
  const { data, error } = await supabase.auth.admin.createUser({ email, password, user_metadata });
  if (error) throw error;
  return data;
}

export default supabase;
