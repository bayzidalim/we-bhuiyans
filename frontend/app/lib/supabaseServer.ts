/**
 * supabaseServer.ts
 *
 * Server-side-only Supabase admin client using the SERVICE ROLE KEY.
 *
 * ⚠️  NEVER import this file from client components or pages.
 *     It must only be used inside Next.js API Route handlers (app/api/**).
 *
 * This replaces:
 *  - backend/src/config/database.js  (pg connection pool)
 *  - backend/src/config/supabase.js  (supabase admin client)
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl) {
  throw new Error('Missing env var: NEXT_PUBLIC_SUPABASE_URL');
}
if (!serviceRoleKey) {
  throw new Error('Missing env var: SUPABASE_SERVICE_ROLE_KEY');
}

/**
 * Admin Supabase client — bypasses Row Level Security.
 * Use for all server-side data operations.
 */
export const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    // Disable auto-refresh and session persistence — this is a server client
    autoRefreshToken: false,
    persistSession: false,
  },
});
