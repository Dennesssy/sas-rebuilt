// Re-export TypeScript implementation to keep backward-compatibility for imports that reference `.js` directly
export * from './db.supabase';
export { default } from './db.supabase';

export const getAuditLogsByTargetUser = async (targetUserId) => {
  if (!supabase) throw new Error('Supabase is not configured');
  const { data, error } = await supabase.from('audit_logs').select('*').eq('target_user_id', targetUserId).order('createdAt', { ascending: false });
  if (error) throw error;
  return data;
};
