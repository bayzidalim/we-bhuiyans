/**
 * PUT /api/admin/members/[id]/profile
 *
 * Updates the extended profile fields for a family member:
 *   biography, photo_public_id, photo_secure_url, place_of_birth,
 *   place_of_death, latitude, longitude, occupation, privacy
 */

import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin, serverError, badRequest, notFound } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';
import { revalidateMembers } from '@/app/lib/revalidatePublic';

const ProfileUpdateSchema = z.object({
    biography: z.string().max(5000).nullable().optional(),
    photo_public_id: z.string().max(300).nullable().optional(),
    photo_secure_url: z.string().url().nullable().optional(),
    place_of_birth: z.string().max(200).nullable().optional(),
    place_of_death: z.string().max(200).nullable().optional(),
    latitude: z.number().min(-90).max(90).nullable().optional(),
    longitude: z.number().min(-180).max(180).nullable().optional(),
    occupation: z.string().max(100).nullable().optional(),
    privacy: z.enum(['public', 'family', 'admin']).optional(),
});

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

    const parseResult = ProfileUpdateSchema.safeParse(body);
    if (!parseResult.success) {
        return badRequest(
            `Invalid profile data: ${parseResult.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(', ')}`
        );
    }

    const { data, error } = await supabaseAdmin
        .from('family_members')
        .update(parseResult.data)
        .eq('id', id)
        .select()
        .single();

    if (error) {
        if (error.code === 'PGRST116') return notFound('Member not found');
        return serverError('Database error', error.message);
    }

    revalidateMembers();
    return NextResponse.json(data);
}
