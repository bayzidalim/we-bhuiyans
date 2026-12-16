/**
 * POST   /api/admin/events   — create a new event (admin only)
 * GET    /api/admin/events   — list ALL events (admin view, including private)
 * DELETE /api/admin/events/[id]   — delete an event
 *
 * Update is at /api/admin/events/[id] PUT.
 */

import { NextResponse } from 'next/server';
import { requireAdmin, serverError, badRequest } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';
import { EventCreateSchema } from '@/app/lib/eventSchema';
import { revalidateEvents } from '@/app/lib/revalidatePublic';

export async function GET(request: Request) {
    const adminResult = await requireAdmin(request);
    if (adminResult instanceof NextResponse) return adminResult;

    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') ?? '100', 10);
    const offset = parseInt(searchParams.get('offset') ?? '0', 10);

    const [{ data, error }, { count }] = await Promise.all([
        supabaseAdmin
            .from('events')
            .select(`
                id, member_id, title, description, event_date, date_precision,
                event_type, location, latitude, longitude, privacy,
                created_at, updated_at,
                family_members ( id, name:full_name )
            `)
            .order('event_date', { ascending: false })
            .range(offset, offset + limit - 1),
        // Total row count for pagination metadata.
        supabaseAdmin.from('events').select('id', { count: 'exact', head: true }),
    ]);

    if (error) return serverError('Database error', error.message);

    return NextResponse.json({
        events: data ?? [],
        pagination: { limit, offset, count: count ?? 0, total: count ?? 0 },
    });
}

export async function POST(request: Request) {
    const adminResult = await requireAdmin(request);
    if (adminResult instanceof NextResponse) return adminResult;
    const { user } = adminResult;

    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return badRequest('Invalid JSON body');
    }

    const parseResult = EventCreateSchema.safeParse(body);
    if (!parseResult.success) {
        return badRequest(
            `Invalid event: ${parseResult.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(', ')}`
        );
    }

    const event = parseResult.data;
    const { data, error } = await supabaseAdmin
        .from('events')
        .insert({
            ...event,
            created_by: user.id,
        })
        .select()
        .single();

    if (error) return serverError('Database error', error.message);

    revalidateEvents();
    return NextResponse.json(data, { status: 201 });
}
