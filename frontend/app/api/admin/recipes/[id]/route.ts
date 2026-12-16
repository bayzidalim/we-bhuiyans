/**
 * PUT    /api/admin/recipes/[id]   — update a recipe
 * DELETE /api/admin/recipes/[id]   — delete a recipe
 */

import { NextResponse } from 'next/server';
import { requireAdmin, serverError, badRequest, notFound } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';
import { RecipeUpdateSchema } from '@/app/lib/recipeSchema';
import { revalidateRecipes } from '@/app/lib/revalidatePublic';

export async function PUT(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const adminResult = await requireAdmin(request);
    if (adminResult instanceof NextResponse) return adminResult;
    const { id } = await params;

    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return badRequest('Invalid JSON body');
    }

    const parseResult = RecipeUpdateSchema.safeParse(body);
    if (!parseResult.success) {
        return badRequest(
            `Invalid recipe: ${parseResult.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(', ')}`
        );
    }

    const { data, error } = await supabaseAdmin
        .from('recipes')
        .update(parseResult.data)
        .eq('id', id)
        .select()
        .single();

    if (error) {
        if (error.code === 'PGRST116') return notFound('Recipe not found');
        return serverError('Database error', error.message);
    }

    revalidateRecipes();
    return NextResponse.json(data);
}

export async function DELETE(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const adminResult = await requireAdmin(request);
    if (adminResult instanceof NextResponse) return adminResult;
    const { id } = await params;

    const { error } = await supabaseAdmin
        .from('recipes')
        .delete()
        .eq('id', id);

    if (error) return serverError('Database error', error.message);

    revalidateRecipes();
    return NextResponse.json({ success: true, id });
}
