/**
 * POST /api/auth
 *
 * Webhook-style endpoint called after a new user signs up via Supabase Auth.
 * Creates a guest notification so admins are aware of new registrations.
 *
 * Replaces: backend/src/routes/auth.js
 */

import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/app/lib/supabaseServer';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { user } = body;

    if (!user?.id || !user?.email) {
      return NextResponse.json({ error: 'Invalid user payload' }, { status: 400 });
    }

    // Fire-and-forget: insert a guest_signup notification for admins
    await supabaseAdmin.from('notifications').insert({
      type: 'guest_signup',
      title: 'New Guest Registered',
      message: `A new guest has signed up: ${user.email}`,
      metadata: { userId: user.id, email: user.email },
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('[auth webhook] error:', err.message);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
