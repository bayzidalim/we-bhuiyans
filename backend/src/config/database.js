const { Pool } = require('pg');

if (!process.env.DATABASE_URL) {
  throw new Error('❌ DATABASE_URL is not set');
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

// pg pool events fire before Fastify logger exists, so process.stdout/stderr is correct here
pool.on('connect', () => {
  process.stdout.write('[db] Connected to Supabase Postgres\n');
});

pool.on('error', (err) => {
  process.stderr.write(`[db] Postgres pool error: ${err.message}\n`);
  process.exit(1);
});

module.exports = pool;
