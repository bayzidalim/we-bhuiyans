/**
 * authHelpers.ts
 *
 * Server-side authentication and authorisation helpers for Next.js API Routes.
 * These replace the Fastify middleware:
 *   - requireAuth     → getAuthUser()
 *   - requireProfile  → ensureProfile()
 *   - requireAdmin    → requireAdmin()
 *
 * All functions accept a standard `Request` object and either return the
 * requested data or a NextResponse with the appropriate error status.
 */

import { NextResponse } from 'next/server';
import { supabaseAdmin } from './supabaseServer';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AuthUser {
  id: string;
  email: string;
  user_metadata: Record<string, unknown>;
}

export interface PlatformMember {
  id: string;
  auth_user_id: string;
  full_name: string;
  email: string;
  role: string;
  status: string;
  is_admin: boolean;
  claimed_tree_person_id: string | null;
  created_at: string;
  updated_at: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Extract the Bearer token from an Authorization header.
 */
function extractToken(request: Request): string | null {
  const authHeader = request.headers.get('authorization');
  if (!authHeader) return null;
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  return token || null;
}

/**
 * Verify a Supabase JWT and return the authenticated user.
 * Returns null if the token is missing, invalid, or expired.
 */
export async function getAuthUser(request: Request): Promise<AuthUser | null> {
  const token = extractToken(request);
  if (!token) return null;

  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data?.user) return null;

  return data.user as AuthUser;
}

/**
 * Like getAuthUser but returns a 401 NextResponse if unauthenticated.
 * Use this as an early-return guard at the top of protected route handlers.
 */
export async function requireAuth(
  request: Request
): Promise<{ user: AuthUser } | NextResponse> {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json(
      { error: 'Missing or invalid authorization token' },
      { status: 401 }
    );
  }
  return { user };
}

/**
 * Fetch the platform_member row for a given Supabase auth user ID.
 * Returns null if no row exists.
 */
export async function getProfile(authUserId: string): Promise<PlatformMember | null> {
  const { data, error } = await supabaseAdmin
    .from('platform_members')
    .select('*')
    .eq('auth_user_id', authUserId)
    .single();

  if (error || !data) return null;
  return data as PlatformMember;
}

/**
 * Ensure a platform_member row exists for the authenticated user.
 * Auto-creates one with role='member' if it doesn't exist yet.
 * Replaces backend userService.ensureUserProfile().
 */
export async function ensureProfile(user: AuthUser): Promise<PlatformMember> {
  const email = user.email;
  const meta = user.user_metadata as Record<string, string>;
  const fullName =
    meta?.full_name || meta?.name || email.split('@')[0] || 'New Member';

  const { data, error } = await supabaseAdmin
    .from('platform_members')
    .upsert(
      {
        auth_user_id: user.id,
        full_name: fullName,
        email: email,
        role: 'member',
        status: 'active',
        is_admin: false,
      },
      {
        onConflict: 'auth_user_id',
        ignoreDuplicates: false,
      }
    )
    .select()
    .single();

  if (error || !data) {
    throw new Error(`Failed to ensure platform member profile: ${error?.message}`);
  }

  return data as PlatformMember;
}

/**
 * requireProfile: Authenticate + ensure platform_member row exists.
 * Returns { user, profile } or a NextResponse(401).
 */
export async function requireProfile(
  request: Request
): Promise<{ user: AuthUser; profile: PlatformMember } | NextResponse> {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) return authResult;

  const { user } = authResult;
  const profile = await ensureProfile(user);

  return { user, profile };
}

/**
 * requireAdmin: Authenticate + ensure profile + verify admin role.
 * Returns { user, profile } or a NextResponse(401/403).
 */
export async function requireAdmin(
  request: Request
): Promise<{ user: AuthUser; profile: PlatformMember } | NextResponse> {
  const profileResult = await requireProfile(request);
  if (profileResult instanceof NextResponse) return profileResult;

  const { user, profile } = profileResult;

  const isAdmin = profile.role === 'admin' || profile.is_admin === true;
  if (!isAdmin) {
    console.warn(`[ADMIN CHECK] DENIED for ${profile.email} (role=${profile.role})`);
    return NextResponse.json({ error: 'Admins only' }, { status: 403 });
  }

  console.info(`[ADMIN CHECK] ALLOWED for ${profile.email}`);
  return { user, profile };
}

// ─── Convenience error responses ──────────────────────────────────────────────

export function notFound(message = 'Not found') {
  return NextResponse.json({ error: message }, { status: 404 });
}

export function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}

export function serverError(message: string, details?: string) {
  return NextResponse.json({ error: message, details }, { status: 500 });
}
