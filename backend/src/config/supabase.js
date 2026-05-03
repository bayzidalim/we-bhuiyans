const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  // Use process.stderr directly here — we're at module init before Fastify logger exists
  process.stderr.write('[supabase] FATAL: Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env\n');
  process.exit(1);
}

// This client has admin privileges (bypasses RLS) — NEVER expose to frontend
const supabase = createClient(supabaseUrl, supabaseServiceKey);

module.exports = supabase;
