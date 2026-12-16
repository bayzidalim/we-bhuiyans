/**
 * Family Dashboard (Single-Page Hub)
 *
 * A warm, family-oriented hub that surfaces:
 *   - Quick stats (members, photos, stories, events, recipes)
 *   - Upcoming events (next 30 days)
 *   - "On this day" memories
 *   - Recent additions
 *   - Quick links to all features
 */

import Link from 'next/link';
import Image from 'next/image';
import StatCard from '@/app/components/StatCard';
import QuickLink from '@/app/components/QuickLink';
import { getDashboardData, type DashboardData } from '@/app/lib/dashboardData';

// Cache the rendered dashboard (ISR): first hit after the window is served from
// cache while a background revalidation refreshes the data, so visitors never
// wait on the Supabase round-trips.
export const revalidate = 60;

async function fetchDashboard(): Promise<DashboardData | null> {
    try {
        return await getDashboardData();
    } catch (err) {
        console.error('Failed to load dashboard', err);
        return null;
    }
}

function formatUpcomingDate(dateStr: string): string {
    const date = new Date(dateStr);
    const now = new Date();
    const diffDays = Math.round((date.getTime() - now.getTime()) / (24 * 60 * 60 * 1000));
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Tomorrow';
    if (diffDays < 7) return `In ${diffDays} days`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export default async function DashboardPage() {
    const data = await fetchDashboard();

    if (!data) {
        return (
            <main className="w-full max-w-6xl mx-auto px-6 py-12">
                <div className="text-center text-red-600">
                    Failed to load dashboard. Please try again later.
                </div>
            </main>
        );
    }

    const { stats, upcoming_events, on_this_day, recent } = data;

    return (
        <main className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-12 md:py-16">
            {/* Welcome header */}
            <header className="mb-12 text-center">
                <h1 className="text-4xl md:text-6xl font-serif font-medium text-gray-900 tracking-tight leading-[1.1] mb-4">
                    Our Family, Today
                </h1>
                <p className="text-lg md:text-xl text-gray-500 font-light max-w-2xl mx-auto leading-relaxed">
                    A snapshot of the moments, milestones, and memories that connect us.
                </p>
            </header>

            {/* Stats grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
                <StatCard label="Family Members" value={stats.total_members} sublabel={`${stats.living_members} living, ${stats.deceased_members} in memory`} color="amber" href="/family-tree" />
                <StatCard label="Photos" value={stats.total_photos} sublabel="Across all albums" color="blue" href="/media" />
                <StatCard label="Stories" value={stats.total_stories} sublabel="Tales from our history" color="green" href="/stories" />
                <StatCard label="Recipes" value={stats.total_recipes} sublabel="From our kitchen" color="orange" href="/recipes" />
            </div>

            {/* Quick links */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-12">
                <QuickLink href="/timeline" icon="📅" label="Timeline" />
                <QuickLink href="/calendar" icon="🗓️" label="Calendar" />
                <QuickLink href="/family-tree" icon="🌳" label="Tree" />
                <QuickLink href="/activity" icon="📰" label="Activity" />
                <QuickLink href="/stories" icon="📖" label="Stories" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Upcoming events */}
                <section className="card-soft-border p-6 bg-white lg:col-span-2">
                    <div className="flex items-center justify-between mb-4 pb-2 border-b border-amber-200">
                        <h2 className="text-xl font-serif text-gray-900">Upcoming</h2>
                        <Link href="/calendar" className="text-xs text-amber-700 hover:text-amber-900 font-medium">
                            View calendar →
                        </Link>
                    </div>
                    {upcoming_events.length === 0 ? (
                        <p className="text-sm text-gray-500 font-light py-4">
                            No upcoming events in the next 30 days.
                        </p>
                    ) : (
                        <ul className="space-y-3">
                            {upcoming_events.map((e) => (
                                <li key={e.id} className="flex items-start gap-3">
                                    <div className="flex-shrink-0 text-center w-12">
                                        <div className="text-xs text-gray-400 uppercase">
                                            {new Date(e.event_date).toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })}
                                        </div>
                                        <div className="text-lg font-serif text-amber-700">
                                            {new Date(e.event_date).getUTCDate()}
                                        </div>
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <h3 className="font-medium text-gray-900 text-sm">{e.title}</h3>
                                        {e.member_name && (
                                            <p className="text-xs text-gray-500">
                                                {e.member_name}
                                            </p>
                                        )}
                                        <p className="text-xs text-amber-600 mt-0.5">
                                            {formatUpcomingDate(e.event_date)}
                                        </p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                {/* On this day */}
                <section className="card-soft-border p-6 bg-amber-50/50">
                    <div className="mb-4 pb-2 border-b border-amber-200">
                        <h2 className="text-xl font-serif text-gray-900">On This Day</h2>
                        <p className="text-xs text-gray-500 mt-1">
                            {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}
                        </p>
                    </div>
                    {on_this_day.length === 0 ? (
                        <p className="text-sm text-gray-500 font-light py-4">
                            No memories from this date.
                        </p>
                    ) : (
                        <ul className="space-y-3">
                            {on_this_day.map((e) => (
                                <li key={e.id} className="text-sm">
                                    <div className="font-medium text-gray-900">{e.title}</div>
                                    <div className="text-xs text-gray-500">{e.year}</div>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </div>

            {/* Recent additions */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-8">
                {/* Recent photos */}
                {recent.photos.length > 0 && (
                    <section className="card-soft-border p-6 bg-white">
                        <div className="flex items-center justify-between mb-4 pb-2 border-b border-amber-200">
                            <h2 className="text-xl font-serif text-gray-900">Recent Photos</h2>
                            <Link href="/media" className="text-xs text-amber-700 hover:text-amber-900 font-medium">
                                View gallery →
                            </Link>
                        </div>
                        <div className="grid grid-cols-4 gap-2">
                            {recent.photos.slice(0, 8).map((p) => (
                                <div key={p.id} className="relative aspect-square rounded-lg overflow-hidden bg-amber-50">
                                    <Image
                                        src={p.secure_url}
                                        alt={p.caption ?? 'Family photo'}
                                        fill
                                        sizes="(max-width: 768px) 25vw, 12vw"
                                        className="object-cover hover:scale-110 transition-transform duration-500"
                                    />
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                {/* Recent stories */}
                {recent.stories.length > 0 && (
                    <section className="card-soft-border p-6 bg-white">
                        <div className="flex items-center justify-between mb-4 pb-2 border-b border-amber-200">
                            <h2 className="text-xl font-serif text-gray-900">Recent Stories</h2>
                            <Link href="/stories" className="text-xs text-amber-700 hover:text-amber-900 font-medium">
                                All stories →
                            </Link>
                        </div>
                        <ul className="space-y-3">
                            {recent.stories.map((s) => (
                                <li key={s.id}>
                                    <Link
                                        href={`/stories/${s.id}`}
                                        className="block hover:bg-amber-50 -mx-2 px-2 py-1 rounded transition-colors"
                                    >
                                        <h3 className="text-sm font-serif text-gray-900">{s.title}</h3>
                                        <p className="text-xs text-gray-500">
                                            {s.language === 'bn' ? '🇧🇩 বাংলা' : '🇬🇧 English'}
                                        </p>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}
            </div>
        </main>
    );
}
