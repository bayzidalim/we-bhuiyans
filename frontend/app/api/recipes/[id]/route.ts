/**
 * GET /api/recipes/[id] — get a single public recipe
 */

import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/app/lib/supabaseServer';
import { serverError, notFound } from '@/app/lib/authHelpers';
import { PUBLIC_ITEM_CACHE } from '@/app/lib/httpCache';

export async function GET(
    _request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const { id } = await params;

    const { data, error } = await supabaseAdmin
        .from('recipes')
        .select(`
            id, title, description, ingredients, instructions, photo_public_id,
            photo_secure_url, origin_member_id, cuisine_type, prep_time_minutes,
            cook_time_minutes, servings, tags, privacy, created_at, updated_at,
            family_members ( id, name:full_name )
        `)
        .eq('id', id)
        .eq('privacy', 'public')
        .single();

    if (error) {
        if (error.code === 'PGRST116') {
            return notFound('Recipe not found');
        }
        return serverError('Database error', error.message);
    }

    return NextResponse.json(data, {
        headers: { 'Cache-Control': PUBLIC_ITEM_CACHE },
    });
}
