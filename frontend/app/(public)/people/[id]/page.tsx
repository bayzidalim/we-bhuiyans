/**
 * Rich Ancestor Profile Page
 *
 * Renders a family_member with biography, photo, achievements, documents,
 * events, and recipes. Distinct from the platform_member social profile
 * (`/profile/[memberId]`).
 *
 * Route: /people/[id]
 */

import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { supabaseAdmin } from '@/app/lib/supabaseServer';

// Statically regenerated every 5 minutes and served from the CDN. Next 16 only
// applies `revalidate` to a dynamic segment when `generateStaticParams` exists,
// so we enumerate the public member ids at build time; ids created later are
// still rendered on demand (`dynamicParams` stays true by default).
export const revalidate = 300;

export async function generateStaticParams() {
    const { data } = await supabaseAdmin
        .from('family_members')
        .select('id')
        .eq('privacy', 'public')
        .limit(500);
    return (data ?? []).map((m: { id: string }) => ({ id: m.id }));
}

interface RichProfileData {
    member: {
        id: string;
        full_name: string;
        gender: string;
        birth_year: number | null;
        death_year: number | null;
        biography: string | null;
        photo_secure_url: string | null;
        place_of_birth: string | null;
        place_of_death: string | null;
        occupation: string | null;
        privacy: string;
    };
    events: Array<{
        id: string;
        title: string;
        description: string | null;
        event_date: string;
        date_precision: string;
        event_type: string;
        location: string | null;
    }>;
    achievements: Array<{
        id: string;
        title: string;
        category: string;
        description: string | null;
        achievement_date: string | null;
    }>;
    documents: Array<{
        id: string;
        title: string;
        document_type: string;
        file_secure_url: string;
        description: string | null;
        document_date: string | null;
    }>;
    recipes: Array<{
        id: string;
        title: string;
        description: string | null;
        photo_secure_url: string | null;
        cuisine_type: string | null;
        tags: string[] | null;
    }>;
}

async function fetchRichProfile(id: string): Promise<RichProfileData | null> {
    try {
        // All five queries go out in a single parallel wave. Every related table
        // is already scoped by the member id, so there is no need to wait for
        // the member row before fetching them (saves a full Supabase round trip).
        const [memberRes, eventsRes, achievementsRes, documentsRes, recipesRes] = await Promise.all([
            supabaseAdmin
                .from('family_members')
                .select(`
                    id, full_name, gender, birth_year, death_year,
                    biography, photo_secure_url,
                    place_of_birth, place_of_death, occupation, privacy
                `)
                .eq('id', id)
                .eq('privacy', 'public')
                .single(),
            supabaseAdmin
                .from('events')
                .select('id, title, description, event_date, date_precision, event_type, location')
                .eq('member_id', id)
                .eq('privacy', 'public')
                .order('event_date', { ascending: true }),
            supabaseAdmin
                .from('achievements')
                .select('id, title, category, description, achievement_date')
                .eq('member_id', id)
                .eq('privacy', 'public')
                .order('achievement_date', { ascending: false, nullsFirst: false }),
            supabaseAdmin
                .from('member_documents')
                .select('id, title, document_type, file_secure_url, description, document_date')
                .eq('member_id', id)
                .eq('privacy', 'public')
                .order('document_date', { ascending: false, nullsFirst: false }),
            supabaseAdmin
                .from('recipes')
                .select('id, title, description, photo_secure_url, cuisine_type, tags')
                .eq('origin_member_id', id)
                .eq('privacy', 'public')
                .order('created_at', { ascending: false }),
        ]);

        if (memberRes.error || !memberRes.data) {
            return null;
        }

        return {
            member: memberRes.data as RichProfileData['member'],
            events: (eventsRes.data ?? []) as RichProfileData['events'],
            achievements: (achievementsRes.data ?? []) as RichProfileData['achievements'],
            documents: (documentsRes.data ?? []) as RichProfileData['documents'],
            recipes: (recipesRes.data ?? []) as RichProfileData['recipes'],
        };
    } catch {
        return null;
    }
}

function formatYear(year: number | null, fallback: string = '?'): string {
    return year ? year.toString() : fallback;
}

function formatEventDate(event: RichProfileData['events'][0]): string {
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

const ACHIEVEMENT_CATEGORY_ICONS: Record<string, string> = {
    education: '🎓',
    career: '💼',
    community: '🤝',
    sports: '⚽',
    arts: '🎨',
    science: '🔬',
    other: '⭐',
};

const DOC_TYPE_LABELS: Record<string, string> = {
    birth_certificate: 'Birth Certificate',
    marriage_certificate: 'Marriage Certificate',
    death_certificate: 'Death Certificate',
    immigration: 'Immigration Record',
    military: 'Military Record',
    letter: 'Letter',
    photograph: 'Photograph',
    other: 'Other Document',
};

export default async function RichProfilePage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const data = await fetchRichProfile(id);

    if (!data) {
        notFound();
    }

    const { member, events, achievements, documents, recipes } = data;
    const isDeceased = member.death_year !== null;
    const lifeSpan = `${formatYear(member.birth_year)} – ${isDeceased ? formatYear(member.death_year, 'present') : 'present'}`;

    return (
        <main className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-12 md:py-16 print:py-4">
            {/* Hero */}
            <header className="mb-12">
                <div className="flex flex-col md:flex-row gap-8 items-start">
                    <div className="flex-shrink-0 mx-auto md:mx-0">
                        <div className="relative w-40 h-40 md:w-56 md:h-56 rounded-2xl overflow-hidden card-soft-border bg-amber-50 shadow-xl">
                            {member.photo_secure_url ? (
                                <Image
                                    src={member.photo_secure_url}
                                    alt={member.full_name}
                                    fill
                                    sizes="(max-width: 768px) 160px, 224px"
                                    className="object-cover"
                                    priority
                                />
                            ) : (
                                <div className="absolute inset-0 flex items-center justify-center text-amber-300 text-6xl">
                                    {member.gender === 'female' ? '👩' : member.gender === 'male' ? '👨' : '🧑'}
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="flex-1 text-center md:text-left">
                        {isDeceased && (
                            <span className="inline-block py-1 px-3 rounded-full bg-gray-100 text-gray-600 text-xs font-bold uppercase tracking-widest mb-3">
                                In Loving Memory
                            </span>
                        )}
                        <h1 className="text-3xl md:text-5xl font-serif font-medium text-gray-900 tracking-tight leading-tight mb-3">
                            {member.full_name}
                        </h1>
                        <p className="text-lg text-amber-700 font-light mb-6">{lifeSpan}</p>

                        <div className="flex flex-wrap gap-3 justify-center md:justify-start text-sm">
                            {member.occupation && (
                                <span className="px-3 py-1 bg-amber-50 text-amber-800 rounded-full text-xs font-medium">
                                    {member.occupation}
                                </span>
                            )}
                            {member.place_of_birth && (
                                <span className="flex items-center gap-1 text-gray-600">
                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                    </svg>
                                    Born in {member.place_of_birth}
                                </span>
                            )}
                            {isDeceased && member.place_of_death && (
                                <span className="flex items-center gap-1 text-gray-600">
                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                    </svg>
                                    Passed in {member.place_of_death}
                                </span>
                            )}
                        </div>
                    </div>
                </div>
            </header>

            <div className="space-y-12">
                {member.biography && (
                    <section className="card-soft-border p-6 md:p-8 bg-white">
                        <h2 className="text-2xl font-serif text-gray-900 mb-4 pb-2 border-b border-amber-200">
                            Biography
                        </h2>
                        <div className="prose prose-stone max-w-none text-gray-700 font-light leading-relaxed whitespace-pre-wrap">
                            {member.biography}
                        </div>
                    </section>
                )}

                {events.length > 0 && (
                    <section className="card-soft-border p-6 md:p-8 bg-white">
                        <h2 className="text-2xl font-serif text-gray-900 mb-6 pb-2 border-b border-amber-200">
                            Life Events
                        </h2>
                        <ol className="space-y-4">
                            {events.map((e) => (
                                <li key={e.id} className="flex gap-4 items-start">
                                    <div className="flex-shrink-0 w-3 h-3 mt-2 rounded-full bg-amber-500 border-2 border-white shadow" />
                                    <div className="flex-1">
                                        <div className="flex flex-wrap items-baseline gap-2 mb-1">
                                            <h3 className="font-serif text-lg text-gray-900">{e.title}</h3>
                                            <span className="text-xs text-gray-400 uppercase tracking-wider">
                                                {formatEventDate(e)}
                                            </span>
                                        </div>
                                        {e.location && (
                                            <p className="text-xs text-gray-500 mb-1">{e.location}</p>
                                        )}
                                        {e.description && (
                                            <p className="text-sm text-gray-600 font-light leading-relaxed">
                                                {e.description}
                                            </p>
                                        )}
                                    </div>
                                </li>
                            ))}
                        </ol>
                    </section>
                )}

                {achievements.length > 0 && (
                    <section className="card-soft-border p-6 md:p-8 bg-white">
                        <h2 className="text-2xl font-serif text-gray-900 mb-6 pb-2 border-b border-amber-200">
                            Achievements
                        </h2>
                        <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {achievements.map((a) => (
                                <li key={a.id} className="flex gap-3 p-3 bg-amber-50 rounded-lg">
                                    <div className="text-2xl">
                                        {ACHIEVEMENT_CATEGORY_ICONS[a.category] ?? '⭐'}
                                    </div>
                                    <div className="flex-1">
                                        <h3 className="font-medium text-gray-900">{a.title}</h3>
                                        {a.achievement_date && (
                                            <p className="text-xs text-gray-500">{a.achievement_date}</p>
                                        )}
                                        {a.description && (
                                            <p className="text-sm text-gray-600 font-light mt-1">{a.description}</p>
                                        )}
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}

                {recipes.length > 0 && (
                    <section>
                        <h2 className="text-2xl font-serif text-gray-900 mb-4">
                            Recipes from {member.full_name}
                        </h2>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            {recipes.map((r) => (
                                <Link key={r.id} href={`/recipes/${r.id}`} className="group block">
                                    <div className="card-soft-border bg-white overflow-hidden">
                                        <div className="relative aspect-square bg-amber-50">
                                            {r.photo_secure_url ? (
                                                <Image
                                                    src={r.photo_secure_url}
                                                    alt={r.title}
                                                    fill
                                                    sizes="(max-width: 768px) 50vw, 25vw"
                                                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                                                />
                                            ) : (
                                                <div className="absolute inset-0 flex items-center justify-center text-amber-300 text-4xl">
                                                    🍽️
                                                </div>
                                            )}
                                        </div>
                                        <div className="p-3">
                                            <h3 className="text-sm font-serif text-gray-900 line-clamp-2 group-hover:text-amber-900">
                                                {r.title}
                                            </h3>
                                        </div>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </section>
                )}

                {documents.length > 0 && (
                    <section className="card-soft-border p-6 md:p-8 bg-white">
                        <h2 className="text-2xl font-serif text-gray-900 mb-6 pb-2 border-b border-amber-200">
                            Documents & Records
                        </h2>
                        <ul className="space-y-3">
                            {documents.map((d) => (
                                <li key={d.id}>
                                    <a
                                        href={d.file_secure_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex items-center gap-3 p-3 rounded-lg hover:bg-amber-50 transition-colors group"
                                    >
                                        <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
                                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                            </svg>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <h3 className="font-medium text-gray-900 group-hover:text-amber-900 truncate">
                                                {d.title}
                                            </h3>
                                            <p className="text-xs text-gray-500">
                                                {DOC_TYPE_LABELS[d.document_type] ?? d.document_type}
                                                {d.document_date && ` • ${d.document_date}`}
                                            </p>
                                        </div>
                                        <svg className="w-4 h-4 text-gray-400 group-hover:text-amber-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                                        </svg>
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}

            </div>
        </main>
    );
}
