/**
 * GET  /api/stories      — list published stories (auth required)
 * POST /api/stories      — create story (admin required)
 * Replaces: backend/src/routes/stories.js
 */

import { NextResponse } from 'next/server';
import { requireAuth, requireAdmin, badRequest, serverError } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';

export async function GET(request: Request) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) return authResult;

  const { data, error } = await supabaseAdmin
    .from('stories')
    .select('id, title, content, language, created_at, updated_at')
    .eq('published', true)
    .order('created_at', { ascending: false });

  if (error) return serverError('Database error', error.message);

  // Return excerpt (first 200 chars of content)
  const stories = (data ?? []).map((s: any) => ({
    ...s,
    content: undefined,
    excerpt: s.content ? s.content.slice(0, 200) : null,
  }));

  return NextResponse.json(stories);
}

export async function POST(request: Request) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) return adminResult;
  const { user } = adminResult;

  const body = await request.json();
  const { title, content, language, published } = body;

  if (!title) return badRequest('title is required');

  const { data, error } = await supabaseAdmin
    .from('stories')
    .insert({
      title,
      content: content ?? null,
      language: language ?? null,
      created_by: user.id,
      published: published !== undefined ? published : true,
    })
    .select()
    .single();

  if (error) return serverError('Database error', error.message);

  // Fire-and-forget notification
  void (async () => {
    try {
      await supabaseAdmin.from('notifications').insert({
        type: 'story_submission',
        title: 'New Story Submitted',
        message: `A new story was added: "${data.title}"`,
        metadata: { storyId: data.id, storyTitle: data.title, authorId: data.created_by },
      });
    } catch { /* non-blocking */ }
  })();

  return NextResponse.json(data, { status: 201 });
}
