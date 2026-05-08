/**
 * GET /api/admin/members/[id]/relations
 * Returns parents, children, and spouses of a family member.
 * Replaces: backend/src/routes/admin.js → GET /members/:id/relations
 */

import { NextResponse } from 'next/server';
import { requireAdmin, notFound, serverError } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;

  const { id } = await params;

  // Verify member exists
  const { data: member } = await supabaseAdmin
    .from('family_members')
    .select('id, father_id, mother_id')
    .eq('id', id)
    .single();

  if (!member) return notFound('Member not found');

  // Run all three queries in parallel
  const [childrenRes, spousesRes] = await Promise.all([
    supabaseAdmin
      .from('family_members')
      .select('*')
      .or(`father_id.eq.${id},mother_id.eq.${id}`),
    supabaseAdmin
      .from('marriages')
      .select('id, husband_id, wife_id, marriage_year')
      .or(`husband_id.eq.${id},wife_id.eq.${id}`),
  ]);

  // Fetch parents
  const parentIds = [member.father_id, member.mother_id].filter(Boolean);
  const parentsRes = parentIds.length > 0
    ? await supabaseAdmin.from('family_members').select('*').in('id', parentIds)
    : { data: [] };

  // Enrich spouses with member data
  const marriages = spousesRes.data ?? [];
  const spouseIds = marriages.map((m) => m.husband_id === id ? m.wife_id : m.husband_id);
  const spouseMembersRes = spouseIds.length > 0
    ? await supabaseAdmin.from('family_members').select('*').in('id', spouseIds)
    : { data: [] };

  const spouses = (spouseMembersRes.data ?? []).map((s: any) => {
    const m = marriages.find((mar) => mar.husband_id === s.id || mar.wife_id === s.id);
    return { ...s, marriage_year: m?.marriage_year ?? null, marriage_id: m?.id ?? null };
  });

  return NextResponse.json({
    parents: parentsRes.data ?? [],
    children: childrenRes.data ?? [],
    spouses,
  });
}
