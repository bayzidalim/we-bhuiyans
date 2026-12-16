/**
 * Family Calendar Page
 *
 * Month-view calendar that surfaces:
 *   - Custom events
 *   - Birthdays
 *   - Death anniversaries
 *   - Wedding anniversaries (when event_type='marriage')
 *
 * Click a date to see all events that day.
 * Navigation: prev/next month, jump to year.
 */

import Link from 'next/link';
import { unstable_cache } from 'next/cache';
import { supabaseAdmin } from '@/app/lib/supabaseServer';

// `/calendar` reads `searchParams` (year/month), so the page itself is always
// rendered per request. Cache the month's events query instead: repeat visits
// and prev/next month navigation then hit the Next.js data cache instead of
// paying a ~250ms round trip to Supabase (ap-south-1) on every request.
const getMonthEvents = unstable_cache(
    async (startDate: string, endDate: string) => {
        const { data, error } = await supabaseAdmin
            .from('events')
            .select(`
                id, member_id, title, description, event_date, event_type,
                family_members ( id, name:full_name )
            `)
            .eq('privacy', 'public')
            .gte('event_date', startDate)
            .lte('event_date', endDate)
            .order('event_date', { ascending: true });

        if (error) {
            console.error('[calendar/page] Failed to fetch events:', error);
        }
        return data ?? [];
    },
    ['calendar-month-events'],
    { revalidate: 300, tags: ['events'] }
);

interface CalendarEvent {
    id: string;
    title: string;
    description: string | null;
    event_date: string;
    event_type: string;
    member_id: string | null;
    member_name: string | null;
    source: 'event';
}

const EVENT_TYPE_COLORS: Record<string, string> = {
    birth: 'bg-rose-100 text-rose-800 border-rose-200',
    death: 'bg-gray-100 text-gray-600 border-gray-200',
    marriage: 'bg-pink-100 text-pink-800 border-pink-200',
    migration: 'bg-blue-100 text-blue-800 border-blue-200',
    education: 'bg-amber-100 text-amber-800 border-amber-200',
    career: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    achievement: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    custom: 'bg-slate-100 text-slate-800 border-slate-200',
};

function getEventColor(type: string): string {
    return EVENT_TYPE_COLORS[type] ?? EVENT_TYPE_COLORS.custom;
}

function buildCalendarGrid(year: number, month: number) {
    // month is 1-12
    const firstDay = new Date(Date.UTC(year, month - 1, 1));
    const lastDay = new Date(Date.UTC(year, month, 0));
    const daysInMonth = lastDay.getUTCDate();

    // Day of week for the 1st (0=Sun, 1=Mon, ...)
    const firstDayOfWeek = firstDay.getUTCDay();
    // We want a Monday-first grid
    const offset = firstDayOfWeek === 0 ? 6 : firstDayOfWeek - 1;

    const cells: Array<{ day: number | null; dateStr: string | null }> = [];

    for (let i = 0; i < offset; i++) {
        cells.push({ day: null, dateStr: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
        const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        cells.push({ day: d, dateStr });
    }
    // Pad to 6 weeks (42 cells) for consistent grid
    while (cells.length < 42) {
        cells.push({ day: null, dateStr: null });
    }
    return cells;
}

const MONTH_NAMES = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
];

export default async function CalendarPage({
    searchParams,
}: {
    searchParams: Promise<{ year?: string; month?: string }>;
}) {
    const params = await searchParams;
    const now = new Date();
    const year = params.year ? parseInt(params.year, 10) : now.getFullYear();
    const month = params.month ? parseInt(params.month, 10) : now.getMonth() + 1;

    // Fetch events for the month (last day of the month, UTC-safe)
    const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
    const endDate = new Date(Date.UTC(year, month, 0)).toISOString().split('T')[0];

    const monthEvents = await getMonthEvents(startDate, endDate);

    // Build event map: date -> events[]
    // TODO(rich): recurring birthdays/death anniversaries require a real
    // `birth_date`/`death_date` column on family_members (we only have year).
    // Add them back here once full dates exist.
    const eventsByDate = new Map<string, CalendarEvent[]>();

    for (const e of monthEvents) {
        const member = Array.isArray(e.family_members) ? e.family_members[0] : e.family_members;
        const calEvent: CalendarEvent = {
            id: e.id,
            title: e.title,
            description: e.description,
            event_date: e.event_date,
            event_type: e.event_type,
            member_id: e.member_id,
            member_name: member?.name ?? null,
            source: 'event',
        };
        const list = eventsByDate.get(e.event_date) ?? [];
        list.push(calEvent);
        eventsByDate.set(e.event_date, list);
    }

    const cells = buildCalendarGrid(year, month);

    // Calculate prev/next month links
    const prevDate = new Date(Date.UTC(year, month - 2, 1));
    const prevYear = prevDate.getUTCFullYear();
    const prevMonth = prevDate.getUTCMonth() + 1;
    const nextDate = new Date(Date.UTC(year, month, 1));
    const nextYear = nextDate.getUTCFullYear();
    const nextMonth = nextDate.getUTCMonth() + 1;

    // Get all events for this month (for the right sidebar)
    const allEventsThisMonth: CalendarEvent[] = [];
    for (const list of eventsByDate.values()) {
        allEventsThisMonth.push(...list);
    }
    allEventsThisMonth.sort((a, b) => a.event_date.localeCompare(b.event_date));

    return (
        <main className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-12 md:py-20">
            {/* Header */}
            <header className="mb-12 text-center">
                <span className="inline-block py-1 px-3 rounded-full bg-indigo-50 border border-indigo-100 text-xs font-bold text-indigo-700 uppercase tracking-widest mb-6">
                  Our Calendar
                </span>
                <h1 className="text-4xl md:text-6xl font-serif font-medium text-gray-900 tracking-tight leading-[1.1] mb-6">
                  Family Calendar
                </h1>
                <p className="text-lg md:text-xl text-gray-500 font-light max-w-2xl mx-auto leading-relaxed">
                  Birthdays, anniversaries, milestones — all the moments that matter.
                </p>
            </header>

            {/* Month navigation */}
            <div className="flex items-center justify-between mb-6">
                <Link
                    href={`/calendar?year=${prevYear}&month=${prevMonth}`}
                    className="flex items-center gap-2 text-amber-700 hover:text-amber-900 font-medium"
                >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                    {MONTH_NAMES[prevMonth - 1]} {prevYear}
                </Link>
                <h2 className="text-2xl md:text-3xl font-serif text-gray-900">
                    {MONTH_NAMES[month - 1]} {year}
                </h2>
                <Link
                    href={`/calendar?year=${nextYear}&month=${nextMonth}`}
                    className="flex items-center gap-2 text-amber-700 hover:text-amber-900 font-medium"
                >
                    {MONTH_NAMES[nextMonth - 1]} {nextYear}
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                </Link>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Calendar grid */}
                <div className="lg:col-span-2">
                    <div className="card-soft-border bg-white overflow-hidden">
                        {/* Day-of-week header */}
                        <div className="grid grid-cols-7 border-b border-gray-200">
                            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                                <div
                                    key={d}
                                    className="px-2 py-3 text-center text-xs font-bold text-gray-500 uppercase tracking-wider"
                                >
                                    {d}
                                </div>
                            ))}
                        </div>
                        {/* Day cells */}
                        <div className="grid grid-cols-7">
                            {cells.map((cell, idx) => {
                                const events = cell.dateStr ? eventsByDate.get(cell.dateStr) ?? [] : [];
                                const isToday =
                                    cell.dateStr === now.toISOString().split('T')[0];
                                return (
                                    <div
                                        key={idx}
                                        className={`min-h-[100px] border-r border-b border-gray-100 p-2 ${
                                            cell.day === null ? 'bg-gray-50' : ''
                                        } ${isToday ? 'bg-amber-50' : ''}`}
                                    >
                                        {cell.day !== null && (
                                            <>
                                                <div className={`text-sm font-medium mb-1 ${isToday ? 'text-amber-900' : 'text-gray-700'}`}>
                                                    {cell.day}
                                                </div>
                                                <div className="space-y-1">
                                                    {events.slice(0, 2).map((ev) => (
                                                        <div
                                                            key={ev.id}
                                                            className={`text-xs px-1.5 py-0.5 rounded border ${getEventColor(ev.event_type)} truncate`}
                                                            title={ev.title}
                                                        >
                                                            {ev.title}
                                                        </div>
                                                    ))}
                                                    {events.length > 2 && (
                                                        <div className="text-xs text-gray-500">
                                                            +{events.length - 2} more
                                                        </div>
                                                    )}
                                                </div>
                                            </>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* Sidebar: list of events this month */}
                <aside className="lg:col-span-1">
                    <h3 className="text-lg font-serif text-gray-900 mb-4">
                        This Month
                    </h3>
                    {allEventsThisMonth.length === 0 ? (
                        <p className="text-sm text-gray-500 font-light">
                            No events scheduled this month.
                        </p>
                    ) : (
                        <ul className="space-y-3">
                            {allEventsThisMonth.map((ev) => {
                                const day = new Date(ev.event_date).getUTCDate();
                                return (
                                    <li
                                        key={ev.id}
                                        className={`p-3 rounded-lg border ${getEventColor(ev.event_type)}`}
                                    >
                                        <div className="flex items-start gap-3">
                                            <div className="flex-shrink-0 text-center">
                                                <div className="text-2xl font-serif leading-none">
                                                    {day}
                                                </div>
                                                <div className="text-xs uppercase tracking-wider mt-1">
                                                    {MONTH_NAMES[month - 1].slice(0, 3)}
                                                </div>
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <h4 className="font-medium text-sm">
                                                    {ev.title}
                                                </h4>
                                                {ev.member_name && (
                                                    <p className="text-xs mt-0.5 opacity-80">
                                                        {ev.member_name}
                                                    </p>
                                                )}
                                                {ev.member_id && (
                                                    <Link
                                                        href={`/profile/${ev.member_id}`}
                                                        className="text-xs underline opacity-75 hover:opacity-100 mt-1 inline-block"
                                                    >
                                                        View profile
                                                    </Link>
                                                )}
                                            </div>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </aside>
            </div>
        </main>
    );
}
