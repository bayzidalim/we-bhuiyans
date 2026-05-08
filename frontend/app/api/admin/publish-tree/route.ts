/**
 * POST /api/admin/publish-tree
 * Exports the current family tree from Supabase and returns the JSON payload.
 * The frontend uses this data directly — no file is written to disk.
 * Replaces: backend/src/routes/admin.js → POST /publish-tree
 *           + backend/scripts/export-family-tree.js
 */

import { NextResponse } from 'next/server';
import { requireAdmin, serverError } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';

export async function POST(request: Request) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;

  try {
    // Fetch all family members and marriages in parallel
    const [membersRes, marriagesRes] = await Promise.all([
      supabaseAdmin.from('family_members').select('*').order('created_at', { ascending: true }),
      supabaseAdmin.from('marriages').select('*'),
    ]);

    if (membersRes.error) return serverError('Failed to fetch members', membersRes.error.message);
    if (marriagesRes.error) return serverError('Failed to fetch marriages', marriagesRes.error.message);

    const members = membersRes.data ?? [];
    const marriages = marriagesRes.data ?? [];

    // Build tree payload — same shape as the old export script
    const nodes = members.map((m: any) => ({
      id: m.id,
      full_name: m.full_name,
      gender: m.gender,
      birth_year: m.birth_year,
      death_year: m.death_year,
      father_id: m.father_id,
      mother_id: m.mother_id,
      user_id: m.user_id,
    }));

    const edges = marriages.map((m: any) => ({
      id: m.id,
      husband_id: m.husband_id,
      wife_id: m.wife_id,
      marriage_year: m.marriage_year,
    }));

    const payload = {
      version: new Date().toISOString(),
      exportedAt: new Date().toISOString(),
      nodeCount: nodes.length,
      edgeCount: edges.length,
      nodes,
      edges,
    };

    return NextResponse.json({
      success: true,
      message: 'Family tree exported successfully',
      data: payload,
    });
  } catch (err: any) {
    console.error('[publish-tree]', err.message);
    return serverError('Failed to publish family tree', err.message);
  }
}
