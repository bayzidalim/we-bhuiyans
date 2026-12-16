/**
 * GET /api/people/[id]/rich-profile
 * Returns a family member with biography, photo, achievements, documents,
 * and timeline events — for the rich ancestor profile page.
 */

import { NextResponse } from 'next/server';
import { notFound, serverError } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';
import { PUBLIC_ITEM_CACHE } from '@/app/lib/httpCache';

export async function GET(
    _request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const { id } = await params;

    try {
        // All five queries are scoped by `id`, so they go out in a single
        // parallel wave instead of five sequential Supabase round trips.
        const [memberRes, eventsRes, achievementsRes, documentsRes, recipesRes] = await Promise.all([
            supabaseAdmin
                .from('family_members')
                .select(`
                    id, full_name, gender, birth_year, death_year,
                    biography, photo_public_id, photo_secure_url,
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
            return notFound('Family member not found');
        }

        return NextResponse.json({
            member: memberRes.data,
            events: eventsRes.data ?? [],
            achievements: achievementsRes.data ?? [],
            documents: documentsRes.data ?? [],
            recipes: recipesRes.data ?? [],
        }, {
            headers: { 'Cache-Control': PUBLIC_ITEM_CACHE },
        });
    } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        return serverError('Failed to load profile', message);
    }
}
