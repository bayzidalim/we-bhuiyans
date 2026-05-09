/**
 * GET /api/auth/me
 * Returns the authenticated user's platform member profile.
 */

import { NextResponse } from 'next/server';
import { requireProfile, serverError } from '@/app/lib/authHelpers';

export async function GET(request: Request) {
  try {
    const profileResult = await requireProfile(request);
    if (profileResult instanceof NextResponse) return profileResult;

    const { profile } = profileResult;

    return NextResponse.json({
      ...profile,
      name: profile.full_name,
      display_name: profile.full_name,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('[auth/me]', message);
    return serverError('Failed to load profile', message);
  }
}
