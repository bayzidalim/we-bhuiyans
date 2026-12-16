/**
 * PUT    /api/admin/events/[id]   — update an event
 * DELETE /api/admin/events/[id]   — delete an event
 */

import { NextResponse } from 'next/server';
import { requireAdmin, serverError, badRequest, notFound } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';
import { EventUpdateSchema } from '@/app/lib/eventSchema';
import { revalidateEvents } from '@/app/lib/revalidatePublic';

export async function PUT(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const adminResult = await requireAdmin(request);
    if (adminResult instanceof NextResponse) return adminResult;
    const { id } = await params;

    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return badRequest('Invalid JSON body');
    }

    const parseResult = EventUpdateSchema.safeParse(body);
    if (!parseResult.success) {
        return badRequest(
            `Invalid event: ${parseResult.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(', ')}`
        );
    }

    const { data, error } = await supabaseAdmin
        .from('events')
        .update(parseResult.data)
        .eq('id', id)
        .select()
        .single();

    if (error) {
        if (error.code === 'PGRST116') return notFound('Event not found');
        return serverError('Database error', error.message);
    }

    revalidateEvents();
    return NextResponse.json(data);
}

export async function DELETE(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const adminResult = await requireAdmin(request);
    if (adminResult instanceof NextResponse) return adminResult;
    const { id } = await params;

    const { error } = await supabaseAdmin
        .from('events')
        .delete()
        .eq('id', id);

    if (error) return serverError('Database error', error.message);

    revalidateEvents();
    return NextResponse.json({ success: true, id });
}
