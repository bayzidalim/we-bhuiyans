/**
 * POST /api/admin/recipes   — create a new recipe (admin only)
 * GET  /api/admin/recipes   — list ALL recipes (admin view, including private)
 */

import { NextResponse } from 'next/server';
import { requireAdmin, serverError, badRequest } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';
import { RecipeCreateSchema } from '@/app/lib/recipeSchema';
import { revalidateRecipes } from '@/app/lib/revalidatePublic';

export async function GET(request: Request) {
    const adminResult = await requireAdmin(request);
    if (adminResult instanceof NextResponse) return adminResult;

    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') ?? '100', 10);
    const offset = parseInt(searchParams.get('offset') ?? '0', 10);

    const [{ data, error }, { count }] = await Promise.all([
        supabaseAdmin
            .from('recipes')
            .select(`
                id, title, description, ingredients, instructions, photo_public_id,
                photo_secure_url, origin_member_id, cuisine_type, prep_time_minutes,
                cook_time_minutes, servings, tags, privacy, created_at, updated_at,
                family_members ( id, name:full_name )
            `)
            .order('created_at', { ascending: false })
            .range(offset, offset + limit - 1),
        // Total row count for pagination metadata.
        supabaseAdmin.from('recipes').select('id', { count: 'exact', head: true }),
    ]);

    if (error) return serverError('Database error', error.message);

    return NextResponse.json({
        recipes: data ?? [],
        pagination: { limit, offset, count: count ?? 0, total: count ?? 0 },
    });
}

export async function POST(request: Request) {
    const adminResult = await requireAdmin(request);
    if (adminResult instanceof NextResponse) return adminResult;
    const { user } = adminResult;

    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return badRequest('Invalid JSON body');
    }

    const parseResult = RecipeCreateSchema.safeParse(body);
    if (!parseResult.success) {
        return badRequest(
            `Invalid recipe: ${parseResult.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(', ')}`
        );
    }

    const recipe = parseResult.data;
    const { data, error } = await supabaseAdmin
        .from('recipes')
        .insert({
            ...recipe,
            created_by: user.id,
        })
        .select()
        .single();

    if (error) return serverError('Database error', error.message);

    revalidateRecipes();
    return NextResponse.json(data, { status: 201 });
}
