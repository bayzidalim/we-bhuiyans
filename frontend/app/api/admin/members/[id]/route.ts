/**
 * GET    /api/admin/members/[id]  — get single member
 * PUT    /api/admin/members/[id]  — update member
 * DELETE /api/admin/members/[id]  — delete member
 * Replaces: backend/src/routes/admin.js
 */

import { NextResponse } from 'next/server';
import { requireAdmin, badRequest, notFound, serverError } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';
import { revalidateMembers } from '@/app/lib/revalidatePublic';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;

  const { id } = await params;
  const { data, error } = await supabaseAdmin
    .from('family_members')
    .select('*')
    .eq('id', id)
    .single();

  if (error || !data) return notFound('Member not found');
  return NextResponse.json(data);
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;

  const { id } = await params;
  const body = await request.json();
  const { full_name, gender, birth_year, death_year, father_id, mother_id } = body;

  if (!full_name) return badRequest('full_name is required');
  if (father_id === id || mother_id === id) {
    return badRequest('Cannot set member as their own parent');
  }

  const { data, error } = await supabaseAdmin
    .from('family_members')
    .update({
      full_name,
      gender: gender ?? null,
      birth_year: birth_year ?? null,
      death_year: death_year ?? null,
      father_id: father_id ?? null,
      mother_id: mother_id ?? null,
    })
    .eq('id', id)
    .select()
    .single();

  if (error || !data) return notFound('Member not found');
  revalidateMembers();
  return NextResponse.json(data);
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;

  const { id } = await params;
  const { data, error } = await supabaseAdmin
    .from('family_members')
    .delete()
    .eq('id', id)
    .select('id')
    .single();

  if (error) {
    // Foreign key violation — member linked as parent or spouse
    if (error.code === '23503') {
      return NextResponse.json(
        { error: 'Cannot delete member because they are linked as a parent or spouse.' },
        { status: 400 }
      );
    }
    return serverError('Database error', error.message);
  }
  if (!data) return notFound('Member not found');
  revalidateMembers();
  return NextResponse.json({ message: 'Member deleted', id });
}
