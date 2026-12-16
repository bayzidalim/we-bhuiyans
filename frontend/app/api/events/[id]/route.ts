/**
 * GET /api/events/[id] — get a single public event
 */

import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/app/lib/supabaseServer';
import { serverError, notFound } from '@/app/lib/authHelpers';
import { PUBLIC_ITEM_CACHE } from '@/app/lib/httpCache';

export async function GET(
    _request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const { id } = await params;

    const { data, error } = await supabaseAdmin
        .from('events')
        .select(`
            id, member_id, title, description, event_date, date_precision,
            event_type, location, latitude, longitude, related_event_id,
            privacy, created_at, updated_at,
            family_members ( id, name:full_name )
        `)
        .eq('id', id)
        .eq('privacy', 'public')
        .single();

    if (error) {
        if (error.code === 'PGRST116') {
            return notFound('Event not found');
        }
        return serverError('Database error', error.message);
    }

    return NextResponse.json(data, {
        headers: { 'Cache-Control': PUBLIC_ITEM_CACHE },
    });
}
