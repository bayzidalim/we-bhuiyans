/**
 * Recipe Detail Page
 *
 * Shows full recipe: photo, title, origin member, description, ingredients,
 * instructions (markdown-rendered), and metadata.
 */

import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { supabaseAdmin } from '@/app/lib/supabaseServer';

// Statically regenerated every 5 minutes and served from the CDN. Next 16 only
// applies `revalidate` to a dynamic segment when `generateStaticParams` exists,
// so we enumerate the public recipe ids at build time; ids created later are
// still rendered on demand (`dynamicParams` stays true by default).
export const revalidate = 300;

export async function generateStaticParams() {
    const { data } = await supabaseAdmin
        .from('recipes')
        .select('id')
        .eq('privacy', 'public')
        .limit(500);
    return (data ?? []).map((r: { id: string }) => ({ id: r.id }));
}

interface RecipeDetail {
    id: string;
    title: string;
    description: string | null;
    ingredients: Array<{ name: string; quantity?: string; unit?: string; notes?: string }>;
    instructions: string;
    photo_secure_url: string | null;
    origin_member_id: string | null;
    cuisine_type: string | null;
    prep_time_minutes: number | null;
    cook_time_minutes: number | null;
    servings: number | null;
    tags: string[] | null;
    family_members: { id: string; name: string } | { id: string; name: string }[] | null;
    created_at: string;
}

function getMemberName(familyMembers: RecipeDetail['family_members']): string | null {
    if (!familyMembers) return null;
    if (Array.isArray(familyMembers)) return familyMembers[0]?.name ?? null;
    return familyMembers.name;
}

/**
 * Lightweight markdown renderer for recipe instructions.
 * Supports: # headings, **bold**, *italic*, - lists, 1. ordered lists, blank lines.
 */
function renderMarkdown(md: string): React.ReactNode {
    const lines = md.split('\n');
    const blocks: React.ReactNode[] = [];
    let listBuffer: string[] = [];
    let listType: 'ul' | 'ol' | null = null;

    const flushList = () => {
        if (listBuffer.length === 0 || !listType) return;
        const items = listBuffer.map((item, i) => (
            <li key={i} className="leading-relaxed" dangerouslySetInnerHTML={{ __html: formatInline(item) }} />
        ));
        if (listType === 'ul') {
            blocks.push(<ul key={`ul-${blocks.length}`} className="list-disc pl-6 space-y-2 my-4">{items}</ul>);
        } else {
            blocks.push(<ol key={`ol-${blocks.length}`} className="list-decimal pl-6 space-y-2 my-4">{items}</ol>);
        }
        listBuffer = [];
        listType = null;
    };

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const trimmed = line.trim();
        if (trimmed === '') {
            flushList();
            continue;
        }
        if (trimmed.startsWith('### ')) {
            flushList();
            blocks.push(<h3 key={i} className="text-lg font-serif text-gray-900 mt-6 mb-2">{trimmed.slice(4)}</h3>);
        } else if (trimmed.startsWith('## ')) {
            flushList();
            blocks.push(<h2 key={i} className="text-2xl font-serif text-gray-900 mt-8 mb-3">{trimmed.slice(3)}</h2>);
        } else if (trimmed.startsWith('# ')) {
            flushList();
            blocks.push(<h1 key={i} className="text-3xl font-serif text-gray-900 mt-8 mb-4">{trimmed.slice(2)}</h1>);
        } else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
            if (listType !== 'ul') flushList();
            listType = 'ul';
            listBuffer.push(trimmed.slice(2));
        } else if (/^\d+\.\s/.test(trimmed)) {
            if (listType !== 'ol') flushList();
            listType = 'ol';
            listBuffer.push(trimmed.replace(/^\d+\.\s/, ''));
        } else {
            flushList();
            blocks.push(<p key={i} className="leading-relaxed my-2" dangerouslySetInnerHTML={{ __html: formatInline(trimmed) }} />);
        }
    }
    flushList();
    return blocks;
}

function formatInline(text: string): string {
    // Bold
    let s = text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    // Italic
    s = s.replace(/\*(.+?)\*/g, '<em>$1</em>');
    return s;
}

export default async function RecipeDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;

    const { data: recipe, error } = await supabaseAdmin
        .from('recipes')
        .select(`
            id, title, description, ingredients, instructions, photo_secure_url,
            origin_member_id, cuisine_type, prep_time_minutes, cook_time_minutes,
            servings, tags, created_at,
            family_members ( id, name:full_name )
        `)
        .eq('id', id)
        .eq('privacy', 'public')
        .single();

    if (error || !recipe) {
        notFound();
    }

    const r = recipe as RecipeDetail;
    const memberName = getMemberName(r.family_members);
    const totalTime = (r.prep_time_minutes ?? 0) + (r.cook_time_minutes ?? 0);

    return (
        <main className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-12 md:py-16 print:py-4">
            {/* Back link */}
            <Link
                href="/recipes"
                className="inline-flex items-center gap-2 text-sm text-amber-700 hover:text-amber-900 mb-6 print:hidden"
            >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Back to all recipes
            </Link>

            {/* Hero */}
            <header className="mb-8">
                {memberName && (
                    <p className="text-sm text-amber-700 font-medium uppercase tracking-wider mb-2">
                        From {memberName}
                    </p>
                )}
                <h1 className="text-3xl md:text-5xl font-serif font-medium text-gray-900 tracking-tight leading-tight mb-4">
                    {r.title}
                </h1>
                {r.description && (
                    <p className="text-lg text-gray-600 font-light leading-relaxed">
                        {r.description}
                    </p>
                )}

                {/* Meta */}
                <div className="flex flex-wrap items-center gap-4 mt-6 text-sm text-gray-600">
                    {r.cuisine_type && (
                        <span className="px-3 py-1 bg-amber-50 text-amber-800 rounded-full text-xs font-medium">
                            {r.cuisine_type}
                        </span>
                    )}
                    {r.prep_time_minutes !== null && (
                        <span><strong>Prep:</strong> {r.prep_time_minutes} min</span>
                    )}
                    {r.cook_time_minutes !== null && (
                        <span><strong>Cook:</strong> {r.cook_time_minutes} min</span>
                    )}
                    {totalTime > 0 && (
                        <span><strong>Total:</strong> {totalTime} min</span>
                    )}
                    {r.servings && (
                        <span><strong>Servings:</strong> {r.servings}</span>
                    )}
                </div>
            </header>

            {/* Photo */}
            {r.photo_secure_url && (
                <div className="relative aspect-[16/9] mb-10 rounded-xl overflow-hidden card-soft-border bg-amber-50">
                    <Image
                        src={r.photo_secure_url}
                        alt={r.title}
                        fill
                        sizes="(max-width: 768px) 100vw, 768px"
                        className="object-cover"
                        priority
                    />
                </div>
            )}

            {/* Body: Ingredients + Instructions */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12">
                {/* Ingredients */}
                <aside className="md:col-span-1">
                    <h2 className="text-xl font-serif text-gray-900 mb-4 pb-2 border-b border-amber-200">
                        Ingredients
                    </h2>
                    {r.ingredients && r.ingredients.length > 0 ? (
                        <ul className="space-y-2">
                            {r.ingredients.map((ing, i) => (
                                <li key={i} className="flex items-start gap-2 text-gray-700">
                                    <span className="text-amber-600 mt-1">•</span>
                                    <span>
                                        {ing.quantity && <strong className="text-gray-900">{ing.quantity} </strong>}
                                        {ing.unit && <span className="text-gray-500">{ing.unit} </span>}
                                        {ing.name}
                                        {ing.notes && (
                                            <span className="text-gray-400 text-sm"> ({ing.notes})</span>
                                        )}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-gray-500 font-light text-sm">No ingredients listed.</p>
                    )}

                    {r.tags && r.tags.length > 0 && (
                        <div className="mt-6">
                            <h3 className="text-xs uppercase tracking-widest text-gray-400 mb-2">Tags</h3>
                            <div className="flex flex-wrap gap-2">
                                {r.tags.map((tag) => (
                                    <span
                                        key={tag}
                                        className="px-2 py-1 bg-gray-100 text-gray-700 rounded-full text-xs"
                                    >
                                        {tag}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}
                </aside>

                {/* Instructions */}
                <article className="md:col-span-2 text-gray-700">
                    <h2 className="text-xl font-serif text-gray-900 mb-4 pb-2 border-b border-amber-200">
                        Instructions
                    </h2>
                    <div className="prose prose-stone max-w-none font-light">
                        {renderMarkdown(r.instructions)}
                    </div>
                </article>
            </div>

            {/* Attribution footer */}
            {memberName && r.origin_member_id && (
                <footer className="mt-12 pt-6 border-t border-gray-200 text-center print:mt-4">
                    <p className="text-sm text-gray-500 font-light">
                        A treasured recipe passed down from{' '}
                        <Link
                            href={`/profile/${r.origin_member_id}`}
                            className="text-amber-700 hover:text-amber-900 font-medium"
                        >
                            {memberName}
                        </Link>
                    </p>
                </footer>
            )}
        </main>
    );
}
