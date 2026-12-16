/**
 * Shared dashboard data loader.
 *
 * Used by both GET /api/dashboard and the server-rendered /dashboard page so
 * the aggregation logic lives in exactly one place.
 */

import { supabaseAdmin } from './supabaseServer';

export interface DashboardRecentEvent {
    id: string;
    title: string;
    event_date: string;
    event_type: string;
    created_at: string;
}

export interface DashboardRecentStory {
    id: string;
    title: string;
    language: string | null;
    created_at: string;
}

export interface DashboardRecentPhoto {
    id: string;
    secure_url: string;
    caption: string | null;
    created_at: string;
}

export interface DashboardData {
    stats: {
        total_members: number;
        living_members: number;
        deceased_members: number;
        total_photos: number;
        total_stories: number;
        total_events: number;
        total_recipes: number;
    };
    upcoming_events: Array<{
        id: string;
        title: string;
        event_date: string;
        event_type: string;
        member_id: string | null;
        member_name: string | null;
    }>;
    on_this_day: Array<{
        id: string;
        title: string;
        event_date: string;
        event_type: string;
        year: number;
    }>;
    recent: {
        events: DashboardRecentEvent[];
        stories: DashboardRecentStory[];
        photos: DashboardRecentPhoto[];
    };
}

/**
 * Aggregate public dashboard data:
 *   - Family stats (total members, living, deceased)
 *   - Upcoming events (next 30 days)
 *   - "On this day" memories (events matching today's month-day in any year)
 *   - Recent additions (photos, stories, events)
 *
 * Performance notes (each round-trip to Supabase costs ~1 RTT, which is
 * significant when the function region and the database region differ):
 *   - All queries are independent, so they run in ONE parallel wave instead of
 *     four sequential ones.
 *   - Totals for photos/stories/events ride along with the list queries via
 *     `count: 'exact'`, replacing seven count-only requests.
 *   - "On this day" filters on the generated `event_month` / `event_day`
 *     columns (see supabase-migrations/004-events-month-day-index.sql) instead
 *     of downloading every public event and filtering in JavaScript.
 */
export async function getDashboardData(): Promise<DashboardData> {
    const now = new Date();
    const today = now.toISOString().split('T')[0];
    const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)
        .toISOString().split('T')[0];
    const monthDay = today.slice(5); // MM-DD, used by the fallback path only
    const month = now.getUTCMonth() + 1;
    const day = now.getUTCDate();

    const [
        membersResult,
        eventsRecentResult,
        upcomingResult,
        onThisDayResult,
        storiesResult,
        photosResult,
        recipesResult,
    ] = await Promise.all([
        // Family tree is small, so one row fetch covers total/living/deceased
        supabaseAdmin
            .from('family_members')
            .select('id, death_year')
            .eq('privacy', 'public'),
        // Recent events + total public event count in a single request
        supabaseAdmin
            .from('events')
            .select('id, title, event_date, event_type, created_at', { count: 'exact' })
            .eq('privacy', 'public')
            .order('created_at', { ascending: false })
            .limit(5),
        // Upcoming events (next 30 days)
        supabaseAdmin
            .from('events')
            .select(`
                id, title, event_date, event_type, member_id,
                family_members ( id, name:full_name )
            `)
            .eq('privacy', 'public')
            .gte('event_date', today)
            .lte('event_date', thirtyDaysFromNow)
            .order('event_date', { ascending: true })
            .limit(10),
        // "On this day" — indexed lookup on the generated month/day columns
        supabaseAdmin
            .from('events')
            .select('id, title, event_date, event_type')
            .eq('privacy', 'public')
            .eq('event_month', month)
            .eq('event_day', day)
            .order('event_date', { ascending: false })
            .limit(10),
        // Recent published stories + total published story count
        supabaseAdmin
            .from('stories')
            .select('id, title, language, created_at', { count: 'exact' })
            .eq('published', true)
            .order('created_at', { ascending: false })
            .limit(5),
        // Recent photos + total photo count
        supabaseAdmin
            .from('photos')
            .select('id, secure_url, caption, created_at', { count: 'exact' })
            .order('created_at', { ascending: false })
            .limit(8),
        // Public recipe count
        supabaseAdmin
            .from('recipes')
            .select('id', { count: 'exact', head: true })
            .eq('privacy', 'public'),
    ]);

    // 1) Family stats
    const publicMembers = (membersResult.data ?? []) as Array<{ id: string; death_year: number | null }>;
    const livingMembers = publicMembers.filter((m) => m.death_year === null).length;

    const stats = {
        total_members: publicMembers.length,
        living_members: livingMembers,
        deceased_members: publicMembers.length - livingMembers,
        total_photos: photosResult.count ?? 0,
        total_stories: storiesResult.count ?? 0,
        total_events: eventsRecentResult.count ?? 0,
        total_recipes: recipesResult.count ?? 0,
    };

    // 2) Upcoming events
    const upcoming_events = (upcomingResult.data ?? []).map((e) => {
        const m = Array.isArray(e.family_members) ? e.family_members[0] : e.family_members;
        return {
            id: e.id,
            title: e.title,
            event_date: e.event_date,
            event_type: e.event_type,
            member_id: e.member_id,
            member_name: m?.name ?? null,
        };
    });

    // 3) "On this day" — fall back to a client-side filter only if the
    //    generated columns are missing (migration 004 not applied yet)
    let onThisDayRows = onThisDayResult.data;
    if (onThisDayResult.error) {
        console.warn('On-this-day indexed query failed, falling back to scan:', onThisDayResult.error.message);
        const { data: allEvents } = await supabaseAdmin
            .from('events')
            .select('id, title, event_date, event_type')
            .eq('privacy', 'public')
            .order('event_date', { ascending: false });
        onThisDayRows = (allEvents ?? [])
            .filter((e) => e.event_date.slice(5) === monthDay)
            .slice(0, 10);
    }

    const on_this_day = (onThisDayRows ?? []).map((e) => ({
        id: e.id,
        title: e.title,
        event_date: e.event_date,
        event_type: e.event_type,
        year: parseInt(e.event_date.slice(0, 4), 10),
    }));

    return {
        stats,
        upcoming_events,
        on_this_day,
        recent: {
            events: (eventsRecentResult.data ?? []) as DashboardRecentEvent[],
            stories: (storiesResult.data ?? []) as DashboardRecentStory[],
            photos: (photosResult.data ?? []) as DashboardRecentPhoto[],
        },
    };
}