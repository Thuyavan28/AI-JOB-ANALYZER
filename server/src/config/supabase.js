const { createClient } = require('@supabase/supabase-js');
const env = require('./env');

// Admin client using service_role key — bypasses RLS for backend operations
const supabaseAdmin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// Anon client — used to verify user JWTs
const supabaseAnon = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY);

module.exports = { supabaseAdmin, supabaseAnon };
