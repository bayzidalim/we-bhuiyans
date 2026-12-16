/**
 * GET /api/calendar — events for a given year/month
 *
 * Aggregates:
 *   - Custom events from the `events` table
 *   - Recurring birthdays (from family_members.birth_year) for living members
 *   - Death anniversaries (from family_members.death_year) for deceased members
 *
 * Query params: year (default current year), month (1-12, optional)
 */

import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/app/lib/supabaseServer';
import { serverError, badRequest } from '@/app/lib/authHelpers';
import { PUBLIC_LIST_CACHE } from '@/app/lib/httpCache';

export interface CalendarEvent {
    id: string;
    title: string;
    description?: string | null;
    event_date: string; // YYYY-MM-DD
    event_type: string;
    source: 'event' | 'birthday' | 'death_anniversary';
    member_id?: string | null;
    member_name?: string | null;
}

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const yearParam = searchParams.get('year');
    const monthParam = searchParams.get('month');

    const year = yearParam ? parseInt(yearParam, 10) : new Date().getFullYear();
    if (isNaN(year) || year < 1 || year > 9999) {
        return badRequest('Invalid year');
    }

    const month = monthParam ? parseInt(monthParam, 10) : null;
    if (month !== null && (isNaN(month) || month < 1 || month > 12)) {
        return badRequest('Invalid month (must be 1-12)');
    }

    try {
        // 1) Fetch public events for the requested range
        const startDate = month ? `${year}-${String(month).padStart(2, '0')}-01` : `${year}-01-01`;
        const endDate = month
            ? new Date(year, month, 0).toISOString().split('T')[0] // last day of month
            : `${year}-12-31`;

        // The two queries are independent, so run them in one parallel wave
        // instead of paying two sequential Supabase round trips.
        const [eventsRes, membersRes] = await Promise.all([
            supabaseAdmin
                .from('events')
                .select(`
                    id, member_id, title, description, event_date, event_type,
                    family_members ( id, name:full_name )
                `)
                .eq('privacy', 'public')
                .gte('event_date', startDate)
                .lte('event_date', endDate)
                .order('event_date', { ascending: true }),
            supabaseAdmin
                .from('family_members')
                .select('id, full_name, birth_year, death_year')
                .eq('privacy', 'public')
                .not('birth_year', 'is', null),
        ]);

        const { data: events, error: eventsError } = eventsRes;
        const { data: members, error: membersError } = membersRes;

        if (eventsError) {
            return serverError('Database error', eventsError.message);
        }
        if (membersError) {
            return serverError('Database error', membersError.message);
        }

        const calendarEvents: CalendarEvent[] = [];

        // Add the custom events
        for (const e of events ?? []) {
            const member = Array.isArray(e.family_members) ? e.family_members[0] : e.family_members;
            calendarEvents.push({
                id: e.id,
                title: e.title,
                description: e.description,
                event_date: e.event_date,
                event_type: e.event_type,
                source: 'event',
                member_id: e.member_id,
                member_name: member?.name ?? null,
            });
        }

        // Add recurring birthdays and death anniversaries
        // NOTE: family_members has no `status` column — deceased is derived from
        // the presence of `death_year`.
        for (const m of members ?? []) {
            if (m.birth_year) {
                // We need full date, but we only have year. Use Jan 1 placeholder.
                // In a real implementation, you might add a `birth_date` column.
                const birthDate = `${year}-${String(1).padStart(2, '0')}-${String(1).padStart(2, '0')}`;
                if (birthDate >= startDate && birthDate <= endDate) {
                    calendarEvents.push({
                        id: `birthday-${m.id}-${year}`,
                        title: `${m.full_name}'s Birthday`,
                        description: `Born in ${m.birth_year}`,
                        event_date: birthDate,
                        event_type: 'birth',
                        source: 'birthday',
                        member_id: m.id,
                        member_name: m.full_name,
                    });
                }
            }

            if (m.death_year) {
                const deathDate = `${year}-${String(1).padStart(2, '0')}-${String(1).padStart(2, '0')}`;
                if (deathDate >= startDate && deathDate <= endDate) {
                    calendarEvents.push({
                        id: `death-anni-${m.id}-${year}`,
                        title: `${m.full_name} Death Anniversary`,
                        description: `Remembering ${m.full_name} (${m.death_year})`,
                        event_date: deathDate,
                        event_type: 'death',
                        source: 'death_anniversary',
                        member_id: m.id,
                        member_name: m.full_name,
                    });
                }
            }
        }

        // Sort by date
        calendarEvents.sort((a, b) => a.event_date.localeCompare(b.event_date));

        return NextResponse.json({
            year,
            month,
            events: calendarEvents,
        }, {
            headers: { 'Cache-Control': PUBLIC_LIST_CACHE },
        });
    } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        return serverError('Calendar fetch failed', message);
    }
}
