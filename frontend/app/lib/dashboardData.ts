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
 */
export async function getDashboardData(): Promise<DashboardData> {
    const now = new Date();
    const today = now.toISOString().split('T')[0];
    const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)
        .toISOString().split('T')[0];
    const monthDay = today.slice(5); // MM-DD for "on this day" lookup

    // 1) Family stats
    const [membersCount, livingCount, deceasedCount, photosCount, storiesCount, eventsCount, recipesCount] = await Promise.all([
        supabaseAdmin.from('family_members').select('id', { count: 'exact', head: true }).eq('privacy', 'public'),
        supabaseAdmin.from('family_members').select('id', { count: 'exact', head: true }).eq('privacy', 'public').is('death_year', null),
        supabaseAdmin.from('family_members').select('id', { count: 'exact', head: true }).eq('privacy', 'public').not('death_year', 'is', null),
        supabaseAdmin.from('photos').select('id', { count: 'exact', head: true }),
        supabaseAdmin.from('stories').select('id', { count: 'exact', head: true }).eq('published', true),
        supabaseAdmin.from('events').select('id', { count: 'exact', head: true }).eq('privacy', 'public'),
        supabaseAdmin.from('recipes').select('id', { count: 'exact', head: true }).eq('privacy', 'public'),
    ]);

    const stats = {
        total_members: membersCount.count ?? 0,
        living_members: livingCount.count ?? 0,
        deceased_members: deceasedCount.count ?? 0,
        total_photos: photosCount.count ?? 0,
        total_stories: storiesCount.count ?? 0,
        total_events: eventsCount.count ?? 0,
        total_recipes: recipesCount.count ?? 0,
    };

    // 2) Upcoming events (next 30 days)
    const { data: upcomingEvents } = await supabaseAdmin
        .from('events')
        .select(`
            id, title, event_date, event_type, member_id,
            family_members ( id, name:full_name )
        `)
        .eq('privacy', 'public')
        .gte('event_date', today)
        .lte('event_date', thirtyDaysFromNow)
        .order('event_date', { ascending: true })
        .limit(10);

    const upcoming_events = (upcomingEvents ?? []).map((e) => {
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

    // 3) "On this day" — events from any year that match today's month-day
    const { data: onThisDay } = await supabaseAdmin
        .from('events')
        .select('id, title, event_date, event_type')
        .eq('privacy', 'public')
        .order('event_date', { ascending: false });

    const on_this_day = (onThisDay ?? [])
        .filter((e) => e.event_date.slice(5) === monthDay)
        .slice(0, 10)
        .map((e) => ({
            id: e.id,
            title: e.title,
            event_date: e.event_date,
            event_type: e.event_type,
            year: parseInt(e.event_date.slice(0, 4), 10),
        }));

    // 4) Recent additions
    const [recentEvents, recentStories, recentPhotos] = await Promise.all([
        supabaseAdmin
            .from('events')
            .select('id, title, event_date, event_type, created_at')
            .eq('privacy', 'public')
            .order('created_at', { ascending: false })
            .limit(5),
        supabaseAdmin
            .from('stories')
            .select('id, title, language, created_at')
            .eq('published', true)
            .order('created_at', { ascending: false })
            .limit(5),
        supabaseAdmin
            .from('photos')
            .select('id, secure_url, caption, created_at')
            .order('created_at', { ascending: false })
            .limit(8),
    ]);

    return {
        stats,
        upcoming_events,
        on_this_day,
        recent: {
            events: (recentEvents.data ?? []) as DashboardRecentEvent[],
            stories: (recentStories.data ?? []) as DashboardRecentStory[],
            photos: (recentPhotos.data ?? []) as DashboardRecentPhoto[],
        },
    };
}