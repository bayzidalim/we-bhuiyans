/**
 * GET  /api/recipes      — list public recipes
 * Query params: origin_member_id, cuisine_type, tag, search, limit, offset
 */

import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/app/lib/supabaseServer';
import { serverError, badRequest } from '@/app/lib/authHelpers';
import { RecipeListQuerySchema } from '@/app/lib/recipeSchema';

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);

    const parseResult = RecipeListQuerySchema.safeParse({
        origin_member_id: searchParams.get('origin_member_id') ?? undefined,
        cuisine_type: searchParams.get('cuisine_type') ?? undefined,
        tag: searchParams.get('tag') ?? undefined,
        search: searchParams.get('search') ?? undefined,
        limit: searchParams.get('limit') ?? undefined,
        offset: searchParams.get('offset') ?? undefined,
    });

    if (!parseResult.success) {
        return badRequest(
            `Invalid query: ${parseResult.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(', ')}`
        );
    }

    const params = parseResult.data;

    let query = supabaseAdmin
        .from('recipes')
        .select(`
            id, title, description, ingredients, instructions, photo_public_id,
            photo_secure_url, origin_member_id, cuisine_type, prep_time_minutes,
            cook_time_minutes, servings, tags, privacy, created_at, updated_at,
            family_members ( id, name:full_name )
        `)
        .eq('privacy', 'public')
        .order('created_at', { ascending: false })
        .range(params.offset, params.offset + params.limit - 1);

    if (params.origin_member_id) {
        query = query.eq('origin_member_id', params.origin_member_id);
    }
    if (params.cuisine_type) {
        query = query.eq('cuisine_type', params.cuisine_type);
    }
    if (params.tag) {
        query = query.contains('tags', [params.tag]);
    }
    if (params.search) {
        query = query.or(`title.ilike.%${params.search}%,description.ilike.%${params.search}%`);
    }

    const { data, error } = await query;

    if (error) return serverError('Database error', error.message);

    // Total matching rows (ignoring limit/offset) for pagination metadata.
    let countQuery = supabaseAdmin
        .from('recipes')
        .select('id', { count: 'exact', head: true })
        .eq('privacy', 'public');
    if (params.origin_member_id) countQuery = countQuery.eq('origin_member_id', params.origin_member_id);
    if (params.cuisine_type) countQuery = countQuery.eq('cuisine_type', params.cuisine_type);
    if (params.tag) countQuery = countQuery.contains('tags', [params.tag]);
    if (params.search) {
        countQuery = countQuery.or(`title.ilike.%${params.search}%,description.ilike.%${params.search}%`);
    }
    const { count } = await countQuery;

    return NextResponse.json({
        recipes: data ?? [],
        pagination: {
            limit: params.limit,
            offset: params.offset,
            count: count ?? 0,
            total: count ?? 0,
        },
    });
}
