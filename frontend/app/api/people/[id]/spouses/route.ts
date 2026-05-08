/**
 * GET /api/people/[id]/spouses
 * Returns all spouses of a family member via the marriages table.
 * Replaces: backend/src/routes/people.js → GET /:id/spouses
 */

import { NextResponse } from 'next/server';
import { requireAuth } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) return authResult;

  const { id } = await params;

  // Find all marriages involving this person
  const { data: marriages, error: marriageError } = await supabaseAdmin
    .from('marriages')
    .select('id, husband_id, wife_id, marriage_year')
    .or(`husband_id.eq.${id},wife_id.eq.${id}`);

  if (marriageError || !marriages?.length) return NextResponse.json([]);

  // Collect the spouse IDs (the other person in each marriage)
  const spouseIds = marriages.map((m) =>
    m.husband_id === id ? m.wife_id : m.husband_id
  );

  const { data: spouseMembers, error: membersError } = await supabaseAdmin
    .from('family_members')
    .select('*')
    .in('id', spouseIds);

  if (membersError) {
    return NextResponse.json({ error: 'Database error' }, { status: 500 });
  }

  // Attach marriage metadata to each spouse
  const result = (spouseMembers ?? []).map((spouse) => {
    const marriage = marriages.find(
      (m) => m.husband_id === spouse.id || m.wife_id === spouse.id
    );
    return {
      ...spouse,
      marriage_year: marriage?.marriage_year ?? null,
      marriage_id: marriage?.id ?? null,
    };
  });

  return NextResponse.json(result);
}
