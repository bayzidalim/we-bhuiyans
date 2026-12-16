/**
 * Interactive Timeline Page
 *
 * Displays family events grouped by decade, with filters by event type
 * and year. Uses server-side data fetching for the initial render.
 */

import Link from 'next/link';
import { supabaseAdmin } from '@/app/lib/supabaseServer';

// Statically regenerated every 5 minutes and served from the CDN, so repeat
// visits skip the serverless function and the Supabase round trip entirely.
export const revalidate = 300;

interface TimelineEvent {
    id: string;
    title: string;
    description: string | null;
    event_date: string;
    date_precision: string;
    event_type: string;
    location: string | null;
    member_id: string | null;
    family_members: { id: string; name: string } | { id: string; name: string }[] | null;
}

const EVENT_TYPE_LABELS: Record<string, string> = {
    birth: 'Born',
    death: 'Passed away',
    marriage: 'Marriage',
    migration: 'Migration',
    education: 'Education',
    career: 'Career',
    achievement: 'Achievement',
    custom: 'Event',
};

const EVENT_TYPE_COLORS: Record<string, string> = {
    birth: 'bg-rose-50 text-rose-700 border-rose-200',
    death: 'bg-gray-100 text-gray-700 border-gray-200',
    marriage: 'bg-pink-50 text-pink-700 border-pink-200',
    migration: 'bg-blue-50 text-blue-700 border-blue-200',
    education: 'bg-amber-50 text-amber-700 border-amber-200',
    career: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    achievement: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    custom: 'bg-slate-50 text-slate-700 border-slate-200',
};

function formatEventDate(event: TimelineEvent): string {
    const date = new Date(event.event_date);
    const year = date.getUTCFullYear();
    switch (event.date_precision) {
        case 'decade':
            return `${Math.floor(year / 10) * 10}s`;
        case 'year':
            return `${year}`;
        case 'approximate':
            return `c. ${year}`;
        case 'month':
            return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', timeZone: 'UTC' });
        case 'exact':
        default:
            return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
    }
}

function getDecadeLabel(year: number): string {
    return `${Math.floor(year / 10) * 10}s`;
}

function getMemberName(familyMembers: TimelineEvent['family_members']): string | null {
    if (!familyMembers) return null;
    if (Array.isArray(familyMembers)) return familyMembers[0]?.name ?? null;
    return familyMembers.name;
}

export default async function TimelinePage() {
    const { data: events, error } = await supabaseAdmin
        .from('events')
        .select(`
            id, title, description, event_date, date_precision, event_type, location, member_id,
            family_members ( id, name:full_name )
        `)
        .eq('privacy', 'public')
        .order('event_date', { ascending: true })
        .limit(500);

    if (error) {
        return (
            <main className="w-full max-w-5xl mx-auto px-6 py-12">
                <div className="text-center text-red-600">Failed to load timeline. Please try again later.</div>
            </main>
        );
    }

    const typedEvents = (events ?? []) as TimelineEvent[];

    // Group by decade
    const eventsByDecade = new Map<string, TimelineEvent[]>();
    for (const e of typedEvents) {
        const year = new Date(e.event_date).getUTCFullYear();
        const decade = getDecadeLabel(year);
        if (!eventsByDecade.has(decade)) {
            eventsByDecade.set(decade, []);
        }
        eventsByDecade.get(decade)!.push(e);
    }

    const decades = Array.from(eventsByDecade.keys()).sort((a, b) => {
        const aYear = parseInt(a, 10);
        const bYear = parseInt(b, 10);
        return aYear - bYear;
    });

    return (
        <main className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-12 md:py-20">
            {/* Header */}
            <header className="mb-12 md:mb-16 text-center">
                <span className="inline-block py-1 px-3 rounded-full bg-amber-50 border border-amber-100 text-xs font-bold text-amber-700 uppercase tracking-widest mb-6">
                  Our History
                </span>
                <h1 className="text-4xl md:text-6xl font-serif font-medium text-gray-900 tracking-tight leading-[1.1] mb-6">
                  Family Timeline
                </h1>
                <p className="text-lg md:text-xl text-gray-500 font-light max-w-2xl mx-auto leading-relaxed">
                  Walk through the milestones that shaped our family across the decades.
                </p>
            </header>

            {/* Quick stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
                <div className="card-soft-border p-4 text-center bg-white">
                    <div className="text-2xl md:text-3xl font-serif text-gray-900">{typedEvents.length}</div>
                    <div className="text-xs text-gray-400 uppercase tracking-widest mt-1">Total Events</div>
                </div>
                <div className="card-soft-border p-4 text-center bg-white">
                    <div className="text-2xl md:text-3xl font-serif text-gray-900">{decades.length}</div>
                    <div className="text-xs text-gray-400 uppercase tracking-widest mt-1">Decades</div>
                </div>
                <div className="card-soft-border p-4 text-center bg-white">
                    <div className="text-2xl md:text-3xl font-serif text-gray-900">
                        {typedEvents.filter((e) => e.event_type === 'birth').length}
                    </div>
                    <div className="text-xs text-gray-400 uppercase tracking-widest mt-1">Births</div>
                </div>
                <div className="card-soft-border p-4 text-center bg-white">
                    <div className="text-2xl md:text-3xl font-serif text-gray-900">
                        {typedEvents.filter((e) => e.event_type === 'marriage').length}
                    </div>
                    <div className="text-xs text-gray-400 uppercase tracking-widest mt-1">Marriages</div>
                </div>
            </div>

            {/* Timeline */}
            {typedEvents.length === 0 ? (
                <div className="card-soft-border p-12 text-center bg-white">
                    <p className="text-gray-500 font-light">
                        No events have been recorded yet. Check back as the family archive grows.
                    </p>
                </div>
            ) : (
                <div className="relative">
                    {/* Vertical line for the timeline */}
                    <div className="absolute left-4 sm:left-1/2 top-0 bottom-0 w-px bg-gradient-to-b from-amber-200 via-amber-300 to-amber-200" />

                    {decades.map((decade) => (
                        <section key={decade} className="mb-12">
                            {/* Decade label */}
                            <div className="relative flex justify-center mb-8">
                                <div className="relative z-10 bg-amber-100 border-2 border-amber-300 text-amber-900 font-serif text-lg md:text-xl font-medium px-6 py-2 rounded-full shadow-sm">
                                    {decade}
                                </div>
                            </div>

                            <ul className="space-y-6">
                                {eventsByDecade.get(decade)!.map((event, idx) => {
                                    const memberName = getMemberName(event.family_members);
                                    const isLeft = idx % 2 === 0;
                                    const colorClass = EVENT_TYPE_COLORS[event.event_type] ?? EVENT_TYPE_COLORS.custom;
                                    const typeLabel = EVENT_TYPE_LABELS[event.event_type] ?? 'Event';

                                    return (
                                        <li
                                            key={event.id}
                                            className="relative flex items-start sm:items-center"
                                        >
                                            {/* Dot on the timeline */}
                                            <div className="absolute left-4 sm:left-1/2 w-3 h-3 -ml-1.5 rounded-full bg-amber-500 border-2 border-white shadow z-10" />

                                            <div className={`w-full pl-12 sm:pl-0 ${isLeft ? 'sm:pr-[calc(50%+24px)] sm:text-right' : 'sm:pl-[calc(50%+24px)]'}`}>
                                                <article className={`card-soft-border p-5 bg-white ${colorClass} border`}>
                                                    <div className={`flex items-center gap-2 mb-2 ${isLeft ? 'sm:justify-end' : ''}`}>
                                                        <span className="text-xs font-bold uppercase tracking-widest">
                                                            {typeLabel}
                                                        </span>
                                                        <span className="text-xs text-gray-400">
                                                            {formatEventDate(event)}
                                                        </span>
                                                    </div>
                                                    <h3 className="text-lg md:text-xl font-serif text-gray-900 mb-1">
                                                        {event.title}
                                                    </h3>
                                                    {memberName && (
                                                        <p className="text-sm text-gray-600 mb-1">
                                                            {memberName}
                                                        </p>
                                                    )}
                                                    {event.location && (
                                                        <p className="text-xs text-gray-500 mb-2 flex items-center gap-1">
                                                            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                                            </svg>
                                                            {event.location}
                                                        </p>
                                                    )}
                                                    {event.description && (
                                                        <p className="text-sm text-gray-600 font-light leading-relaxed mt-2">
                                                            {event.description}
                                                        </p>
                                                    )}
                                                    {event.member_id && memberName && (
                                                        <Link
                                                            href={`/profile/${event.member_id}`}
                                                            className="inline-block mt-3 text-xs text-amber-700 hover:text-amber-900 font-medium"
                                                        >
                                                            View profile →
                                                        </Link>
                                                    )}
                                                </article>
                                            </div>
                                        </li>
                                    );
                                })}
                            </ul>
                        </section>
                    ))}
                </div>
            )}
        </main>
    );
}
