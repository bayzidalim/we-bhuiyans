/**
 * GET  /api/events      — list public events (timeline + calendar)
 * Query params: member_id, event_type, year, start_date, end_date, limit, offset
 *
 * Used by:
 *   - Interactive Timeline page
 *   - Family Calendar page
 *   - Member profile pages (member-scoped events)
 */

import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/app/lib/supabaseServer';
import { serverError, badRequest } from '@/app/lib/authHelpers';
import { EventListQuerySchema } from '@/app/lib/eventSchema';

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);

    const parseResult = EventListQuerySchema.safeParse({
        member_id: searchParams.get('member_id') ?? undefined,
        event_type: searchParams.get('event_type') ?? undefined,
        year: searchParams.get('year') ?? undefined,
        start_date: searchParams.get('start_date') ?? undefined,
        end_date: searchParams.get('end_date') ?? undefined,
        limit: searchParams.get('limit') ?? undefined,
        offset: searchParams.get('offset') ?? undefined,
    });

    if (!parseResult.success) {
        return badRequest(
            `Invalid query parameters: ${parseResult.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(', ')}`
        );
    }

    const params = parseResult.data;

    // Only return public events for the public API
    let query = supabaseAdmin
        .from('events')
        .select(`
            id, member_id, title, description, event_date, date_precision,
            event_type, location, latitude, longitude, related_event_id,
            privacy, created_at, updated_at,
            family_members ( id, name:full_name )
        `)
        .eq('privacy', 'public')
        .order('event_date', { ascending: true })
        .range(params.offset, params.offset + params.limit - 1);

    if (params.member_id) {
        query = query.eq('member_id', params.member_id);
    }
    if (params.event_type) {
        query = query.eq('event_type', params.event_type);
    }
    if (params.year) {
        // Use date range to filter by year
        const start = `${params.year}-01-01`;
        const end = `${params.year}-12-31`;
        query = query.gte('event_date', start).lte('event_date', end);
    }
    if (params.start_date) {
        query = query.gte('event_date', params.start_date);
    }
    if (params.end_date) {
        query = query.lte('event_date', params.end_date);
    }

    const { data, error } = await query;

    if (error) return serverError('Database error', error.message);

    // Total matching rows (ignoring limit/offset) for pagination metadata.
    let countQuery = supabaseAdmin
        .from('events')
        .select('id', { count: 'exact', head: true })
        .eq('privacy', 'public');
    if (params.member_id) countQuery = countQuery.eq('member_id', params.member_id);
    if (params.event_type) countQuery = countQuery.eq('event_type', params.event_type);
    if (params.year) {
        countQuery = countQuery.gte('event_date', `${params.year}-01-01`).lte('event_date', `${params.year}-12-31`);
    }
    if (params.start_date) countQuery = countQuery.gte('event_date', params.start_date);
    if (params.end_date) countQuery = countQuery.lte('event_date', params.end_date);
    const { count } = await countQuery;

    return NextResponse.json({
        events: data ?? [],
        pagination: {
            limit: params.limit,
            offset: params.offset,
            count: count ?? 0,
            total: count ?? 0,
        },
    });
}
