/**
 * GET /api/people/[id]/rich-profile
 * Returns a family member with biography, photo, achievements, documents,
 * and timeline events — for the rich ancestor profile page.
 */

import { NextResponse } from 'next/server';
import { notFound, serverError } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';

export async function GET(
    _request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const { id } = await params;

    try {
        // 1) Fetch the family member — public profiles only, with public-safe fields
        const { data: member, error: memberError } = await supabaseAdmin
            .from('family_members')
            .select(`
                id, name, gender, birth_year, death_year, status,
                biography, photo_public_id, photo_secure_url,
                place_of_birth, place_of_death, occupation, privacy
            `)
            .eq('id', id)
            .eq('privacy', 'public')
            .single();

        if (memberError || !member) {
            return notFound('Family member not found');
        }

        // 2) Fetch related public events for this member
        const { data: events } = await supabaseAdmin
            .from('events')
            .select('id, title, description, event_date, date_precision, event_type, location')
            .eq('member_id', id)
            .eq('privacy', 'public')
            .order('event_date', { ascending: true });

        // 3) Fetch public achievements
        const { data: achievements } = await supabaseAdmin
            .from('achievements')
            .select('id, title, category, description, achievement_date')
            .eq('member_id', id)
            .eq('privacy', 'public')
            .order('achievement_date', { ascending: false, nullsFirst: false });

        // 4) Fetch public documents
        const { data: documents } = await supabaseAdmin
            .from('member_documents')
            .select('id, title, document_type, file_secure_url, description, document_date')
            .eq('member_id', id)
            .eq('privacy', 'public')
            .order('document_date', { ascending: false, nullsFirst: false });

        // 5) Fetch recipes attributed to this member
        const { data: recipes } = await supabaseAdmin
            .from('recipes')
            .select('id, title, description, photo_secure_url, cuisine_type, tags')
            .eq('origin_member_id', id)
            .eq('privacy', 'public')
            .order('created_at', { ascending: false });

        return NextResponse.json({
            member,
            events: events ?? [],
            achievements: achievements ?? [],
            documents: documents ?? [],
            recipes: recipes ?? [],
        });
    } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        return serverError('Failed to load profile', message);
    }
}
