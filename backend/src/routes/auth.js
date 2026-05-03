const { requireProfile } = require('../middleware/auth');
const supabase = require('../config/supabase');

/**
 * Auth Routes
 *
 * GET /api/auth/me
 *   Requires a valid Supabase session token.
 *   Returns the authenticated user's platform profile.
 */
async function authRoutes(fastify, options) {

  // --- GET /api/auth/me (Sync & Retrieve User) ---
  // Returns: { id, full_name, email, role, is_admin, avatar_url, status, ... }
  fastify.get('/me', { preHandler: requireProfile }, async (request, reply) => {
    try {
      const { user, profile } = request;

      return {
        id: profile.id,
        full_name: profile.full_name,
        // Legacy aliases kept for backwards-compatibility with older clients
        name: profile.full_name,
        display_name: profile.full_name,
        email: profile.email,
        role: profile.role,
        is_admin: profile.is_admin,
        avatar_url: user.user_metadata?.avatar_url || null,
        status: profile.status,
        auth_user_id: profile.auth_user_id,
        created_at: profile.created_at,
      };

    } catch (err) {
      request.log.error('Auth sync error:', err);
      return reply.code(500).send({ error: 'Internal Server Error' });
    }
  });

}

module.exports = authRoutes;
