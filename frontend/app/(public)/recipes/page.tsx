/**
 * Family Recipe Collection Page
 *
 * Browse all public family recipes. Filterable by origin member, cuisine,
 * or tag (client-side filter UI in a follow-up if needed).
 */

import Link from 'next/link';
import Image from 'next/image';
import { supabaseAdmin } from '@/app/lib/supabaseServer';

// Statically regenerated every 5 minutes and served from the CDN.
export const revalidate = 300;

interface RecipeRow {
    id: string;
    title: string;
    description: string | null;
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

function getMemberName(familyMembers: RecipeRow['family_members']): string | null {
    if (!familyMembers) return null;
    if (Array.isArray(familyMembers)) return familyMembers[0]?.name ?? null;
    return familyMembers.name;
}

function getTotalTime(r: RecipeRow): number | null {
    const total = (r.prep_time_minutes ?? 0) + (r.cook_time_minutes ?? 0);
    return total > 0 ? total : null;
}

export default async function RecipesPage() {
    const { data: recipes, error } = await supabaseAdmin
        .from('recipes')
        .select(`
            id, title, description, photo_secure_url, origin_member_id, cuisine_type,
            prep_time_minutes, cook_time_minutes, servings, tags, created_at,
            family_members ( id, name:full_name )
        `)
        .eq('privacy', 'public')
        .order('created_at', { ascending: false })
        .limit(100);

    if (error) {
        return (
            <main className="w-full max-w-6xl mx-auto px-6 py-12">
                <div className="text-center text-red-600">
                    Failed to load recipes. Please try again later.
                </div>
            </main>
        );
    }

    const typedRecipes = (recipes ?? []) as RecipeRow[];

    return (
        <main className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-12 md:py-20">
            {/* Header */}
            <header className="mb-12 md:mb-16 text-center max-w-3xl mx-auto">
                <span className="inline-block py-1 px-3 rounded-full bg-orange-50 border border-orange-100 text-xs font-bold text-orange-700 uppercase tracking-widest mb-6">
                  Cook Like Your Ancestors
                </span>
                <h1 className="text-4xl md:text-6xl font-serif font-medium text-gray-900 tracking-tight leading-[1.1] mb-6">
                  Family Recipes
                </h1>
                <p className="text-lg md:text-xl text-gray-500 font-light leading-relaxed">
                  Every dish carries a story. Discover the recipes that have
                  defined our family gatherings for generations.
                </p>
            </header>

            {/* Stats */}
            <div className="card-soft-border p-4 text-center bg-white max-w-xs mx-auto mb-12">
                <div className="text-3xl font-serif text-gray-900">{typedRecipes.length}</div>
                <div className="text-xs text-gray-400 uppercase tracking-widest mt-1">
                    Recipes in Collection
                </div>
            </div>

            {typedRecipes.length === 0 ? (
                <div className="card-soft-border p-12 text-center bg-white">
                    <p className="text-gray-500 font-light">
                        No recipes have been shared yet. Be the first to contribute!
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {typedRecipes.map((recipe) => {
                        const memberName = getMemberName(recipe.family_members);
                        const totalTime = getTotalTime(recipe);
                        return (
                            <Link
                                key={recipe.id}
                                href={`/recipes/${recipe.id}`}
                                className="group block"
                            >
                                <article className="card-soft-border bg-white overflow-hidden h-full flex flex-col hover:shadow-lg transition-all duration-500">
                                    {/* Photo */}
                                    <div className="relative aspect-[4/3] bg-gradient-to-br from-amber-50 to-orange-50 overflow-hidden">
                                        {recipe.photo_secure_url ? (
                                            <Image
                                                src={recipe.photo_secure_url}
                                                alt={recipe.title}
                                                fill
                                                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                                                className="object-cover group-hover:scale-105 transition-transform duration-700"
                                            />
                                        ) : (
                                            <div className="absolute inset-0 flex items-center justify-center text-amber-300">
                                                <svg className="w-20 h-20" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M3 3h18v18H3V3zm14 8a2 2 0 11-4 0 2 2 0 014 0zM3 17l5-5 4 4 3-3 6 6" />
                                                </svg>
                                            </div>
                                        )}
                                    </div>

                                    {/* Content */}
                                    <div className="p-5 flex-1 flex flex-col">
                                        <h3 className="text-xl font-serif text-gray-900 mb-2 group-hover:text-amber-900 transition-colors line-clamp-2">
                                            {recipe.title}
                                        </h3>

                                        {memberName && (
                                            <p className="text-xs text-amber-700 font-medium uppercase tracking-wider mb-2">
                                                From {memberName}
                                            </p>
                                        )}

                                        {recipe.description && (
                                            <p className="text-sm text-gray-600 font-light leading-relaxed line-clamp-3 mb-4 flex-1">
                                                {recipe.description}
                                            </p>
                                        )}

                                        <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500 mt-auto pt-3 border-t border-gray-100">
                                            {recipe.cuisine_type && (
                                                <span className="px-2 py-1 bg-amber-50 text-amber-800 rounded-full">
                                                    {recipe.cuisine_type}
                                                </span>
                                            )}
                                            {totalTime && (
                                                <span className="flex items-center gap-1">
                                                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                    </svg>
                                                    {totalTime} min
                                                </span>
                                            )}
                                            {recipe.servings && (
                                                <span className="flex items-center gap-1">
                                                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857" />
                                                    </svg>
                                                    {recipe.servings}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </article>
                            </Link>
                        );
                    })}
                </div>
            )}
        </main>
    );
}
