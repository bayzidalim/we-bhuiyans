import { createClient } from '@supabase/supabase-js';
import fs from 'node:fs';
import path from 'node:path';

function loadEnvFile() {
  const envPath = path.join(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return;

  for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const separator = trimmed.indexOf('=');
    if (separator === -1) continue;

    const key = trimmed.slice(0, separator);
    const value = trimmed.slice(separator + 1).replace(/^["']|["']$/g, '');
    if (!process.env[key]) process.env[key] = value;
  }
}

function pass(name, details) {
  console.log(`✅ ${name}`);
  if (details) console.log(`   ${details}`);
  return true;
}

function fail(name, details) {
  console.error(`❌ ${name}`);
  if (details) console.error(`   ${details}`);
  return false;
}

async function countRows(client, table, options = {}) {
  let query = client.from(table).select('*', { count: 'exact', head: true });
  if (options.publishedOnly) query = query.eq('published', true);
  return query;
}

loadEnvFile();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !anonKey || !serviceRoleKey) {
  fail(
    'Environment configuration',
    'Set NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY in frontend/.env.local or the shell.'
  );
  process.exit(1);
}

const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const supabaseAnon = createClient(supabaseUrl, anonKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const checks = [];

const feedRpc = await supabaseAdmin.rpc('get_activity_feed', { lim: 5, off: 0 });
checks.push(
  feedRpc.error
    ? fail('RPC get_activity_feed exists', feedRpc.error.message)
    : pass('RPC get_activity_feed exists', `Returned ${Array.isArray(feedRpc.data) ? feedRpc.data.length : 0} activity item(s).`)
);

const searchRpc = await supabaseAdmin.rpc('unified_search', { query: 'family' });
checks.push(
  searchRpc.error
    ? fail('RPC unified_search exists', searchRpc.error.message)
    : pass('RPC unified_search exists', 'Search RPC responded successfully.')
);

const descendantsRpc = await supabaseAdmin.rpc('get_descendants', {
  member_id: '00000000-0000-0000-0000-000000000000',
});
checks.push(
  descendantsRpc.error
    ? fail('RPC get_descendants exists', descendantsRpc.error.message)
    : pass('RPC get_descendants exists', `Returned ${Array.isArray(descendantsRpc.data) ? descendantsRpc.data.length : 0} row(s) for dummy UUID.`)
);

for (const [table, label, options] of [
  ['photo_albums', 'photo_albums has rows', {}],
  ['photos', 'photos has rows', {}],
  ['stories', 'stories has published rows', { publishedOnly: true }],
]) {
  const { count, error } = await countRows(supabaseAdmin, table, options);
  checks.push(error ? fail(label, error.message) : count > 0 ? pass(label, `${count} row(s).`) : fail(label, '0 rows found.'));
}

for (const [client, scope] of [
  [supabaseAdmin, 'service role'],
  [supabaseAnon, 'anonymous public read'],
]) {
  for (const table of ['photo_albums', 'photos']) {
    const { error } = await client.from(table).select('id').limit(1);
    checks.push(error ? fail(`${scope}: can SELECT ${table}`, error.message) : pass(`${scope}: can SELECT ${table}`));
  }
  const { error } = await client.from('stories').select('id').eq('published', true).limit(1);
  checks.push(error ? fail(`${scope}: can SELECT published stories`, error.message) : pass(`${scope}: can SELECT published stories`));
}

const failed = checks.filter((ok) => !ok).length;
console.log('');
console.log(failed === 0 ? 'All database checks passed.' : `${failed} database check(s) failed.`);
process.exit(failed === 0 ? 0 : 1);
