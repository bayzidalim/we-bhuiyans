/**
 * GET  /api/posts/[postId]/comments  — list comments on a post
 * POST /api/posts/[postId]/comments  — add a comment (anonymous allowed)
 * Replaces: backend/src/routes/posts.js
 */

import { NextResponse } from 'next/server';
import { badRequest, notFound, serverError } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';
import { requireVisiblePost } from '../../postAccess';

interface CommentRow {
  platform_members?: { full_name: string | null } | null;
  [key: string]: unknown;
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ postId: string }> }
) {
  const { postId } = await params;
  const accessError = await requireVisiblePost(request, postId);
  if (accessError) return accessError;

  const { data, error } = await supabaseAdmin
    .from('post_comments')
    .select(`
      *,
      platform_members ( full_name )
    `)
    .eq('post_id', postId)
    .order('created_at', { ascending: true });

  if (error) return serverError('Internal server error', error.message);

  const comments = ((data ?? []) as CommentRow[]).map((c) => ({
    ...c,
    member_full_name: c.platform_members?.full_name ?? null,
    platform_members: undefined,
  }));

  return NextResponse.json(comments);
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ postId: string }> }
) {
  const { postId } = await params;
  const accessError = await requireVisiblePost(request, postId);
  if (accessError) return accessError;

  const body = await request.json();
  const { author_name, content, author_platform_member_id } = body;

  if (!author_name?.trim() || !content?.trim()) {
    return badRequest('Author name and content are required');
  }
  if (content.trim().length > 500) {
    return badRequest('Comment must be 500 characters or less');
  }

  // Verify post exists
  const { data: post } = await supabaseAdmin
    .from('member_posts')
    .select('id')
    .eq('id', postId)
    .single();

  if (!post) return notFound('Post not found');

  const { data, error } = await supabaseAdmin
    .from('post_comments')
    .insert({
      post_id: postId,
      author_name: author_name.trim(),
      content: content.trim(),
      author_platform_member_id: author_platform_member_id ?? null,
    })
    .select()
    .single();

  if (error) return serverError('Internal server error', error.message);
  return NextResponse.json(data, { status: 201 });
}
