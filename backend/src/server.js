require('dotenv').config();

const Fastify = require('fastify');
const cors = require('@fastify/cors');
const multipart = require('@fastify/multipart');
const rateLimit = require('@fastify/rate-limit');

// ─── Route modules ────────────────────────────────────────────────────────────
const { requireAdmin } = require('./middleware/auth');
const peopleRoutes      = require('./routes/people');
const adminRoutes       = require('./routes/admin');
const searchRoutes      = require('./routes/search');
const uploadRoutes      = require('./routes/uploads');
const publicMediaRoutes = require('./routes/public_media');
const storiesRoutes     = require('./routes/stories');
const profileRoutes     = require('./routes/profiles');
const postRoutes        = require('./routes/posts');
const feedRoutes        = require('./routes/feed');
const notificationRoutes = require('./routes/notifications');
const authRoutes        = require('./routes/auth');

// ─── Environment validation ───────────────────────────────────────────────────
['DATABASE_URL', 'SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY'].forEach((key) => {
  if (!process.env[key]) {
    throw new Error(`❌ Missing env var: ${key}`);
  }
});

// ─── Fastify instance ─────────────────────────────────────────────────────────
const fastify = Fastify({ logger: true });

// ─── CORS — strict allowlist, NOT open wildcard ───────────────────────────────
// Build the allowlist from env (comma-separated list of allowed origins)
// Example: ALLOWED_ORIGINS=https://webhuiyans.com,https://www.webhuiyans.com
const allowedOrigins = (process.env.ALLOWED_ORIGINS || 'http://localhost:3000')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

fastify.register(cors, {
  origin: (origin, cb) => {
    // Allow requests with no origin (server-to-server, curl, Postman)
    if (!origin) return cb(null, true);
    if (allowedOrigins.includes(origin)) return cb(null, true);
    fastify.log.warn(`[CORS] Blocked origin: ${origin}`);
    cb(new Error(`Origin '${origin}' not allowed by CORS policy`), false);
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
});

// ─── Rate Limiting ────────────────────────────────────────────────────────────
// Global default: 120 requests per minute per IP.
// Individual routes can override with their own limits.
fastify.register(rateLimit, {
  global: true,
  max: 120,
  timeWindow: '1 minute',
  // Stricter limits on write/search endpoints are applied per-route via config
  errorResponseBuilder: (_req, context) => ({
    error: 'Too Many Requests',
    message: `Rate limit exceeded. Try again after ${Math.ceil(context.ttl / 1000)}s.`,
    statusCode: 429,
  }),
});

// ─── Multipart (file uploads) ─────────────────────────────────────────────────
fastify.register(multipart, {
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
    files: 1,
  },
});

// ─── Routes ───────────────────────────────────────────────────────────────────
fastify.register(authRoutes,         { prefix: '/api/auth' });
fastify.register(peopleRoutes,       { prefix: '/api/people' });
fastify.register(publicMediaRoutes,  { prefix: '/api/media' });
fastify.register(adminRoutes,        { prefix: '/api/admin' });
fastify.register(searchRoutes,       { prefix: '/api/search' });
fastify.register(uploadRoutes,       { prefix: '/api/admin/uploads' });
fastify.register(storiesRoutes,      { prefix: '/api/stories' });
fastify.register(profileRoutes,      { prefix: '/api/profile' });
fastify.register(postRoutes,         { prefix: '/api/posts' });
fastify.register(feedRoutes,         { prefix: '/api/feed' });
fastify.register(notificationRoutes, { prefix: '/api/admin/notifications' });

// ─── Misc endpoints ───────────────────────────────────────────────────────────
fastify.get('/', async () => ({ status: 'ok', message: 'We Bhuiyans Family Back-end' }));

fastify.get('/api/admin/health', { preHandler: requireAdmin }, async () => ({
  ok: true,
  message: 'Admin backend alive',
}));

// ─── Start server ─────────────────────────────────────────────────────────────
const start = async () => {
  try {
    const port = Number(process.env.PORT) || 3000;
    await fastify.listen({ port, host: '0.0.0.0' });
    fastify.log.info(`🚀 Server running on http://0.0.0.0:${port}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
