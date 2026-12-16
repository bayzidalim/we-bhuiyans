/**
 * GET  /api/stories      — list published stories
 * POST /api/stories      — create story (any authenticated user)
 * Replaces: backend/src/routes/stories.js
 */

import { NextResponse } from 'next/server';
import { requireAdmin, requireProfile, badRequest, serverError } from '@/app/lib/authHelpers';
import { supabaseAdmin } from '@/app/lib/supabaseServer';
import { revalidateStories } from '@/app/lib/revalidatePublic';

interface StoryRow {
  id: string;
  title: string;
  content: string | null;
  language: string | null;
  published: boolean;
  created_at: string;
  updated_at: string | null;
  story_images?: Array<{
    id: string;
    secure_url: string;
    width: number;
    height: number;
    caption: string | null;
    created_at: string;
  }> | null;
}

function getExcerpt(content: string | null) {
  if (!content) return null;
  return content.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim().slice(0, 220);
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const includeUnpublished = searchParams.get('include_unpublished') === 'true';
  const queryText = searchParams.get('q')?.trim().toLowerCase() ?? '';
  const language = searchParams.get('language') ?? 'all';

  if (includeUnpublished) {
    const adminResult = await requireAdmin(request);
    if (adminResult instanceof NextResponse) return adminResult;
  }

  let query = supabaseAdmin
    .from('stories')
    .select(`
      id, title, content, language, published, created_at, updated_at,
      story_images ( id, secure_url, width, height, caption, created_at )
    `)
    .order('created_at', { ascending: false });

  if (!includeUnpublished) {
    query = query.eq('published', true);
  }

  const { data, error } = await query;

  if (error) return serverError('Database error', error.message);

  const stories = ((data ?? []) as StoryRow[])
    .filter((s) => {
      const matchesLanguage = language === 'all' || s.language === language;
      const haystack = `${s.title} ${s.content ?? ''}`.toLowerCase();
      const matchesQuery = !queryText || haystack.includes(queryText);
      return matchesLanguage && matchesQuery;
    })
    .map((s) => ({
      id: s.id,
      title: s.title,
      language: s.language,
      published: s.published,
      created_at: s.created_at,
      updated_at: s.updated_at,
      excerpt: getExcerpt(s.content),
      image_count: s.story_images?.length ?? 0,
      cover_image: s.story_images?.[0] ?? null,
    }));

  return NextResponse.json(stories);
}

export async function POST(request: Request) {
  // Any authenticated user with a profile can create stories
  const profileResult = await requireProfile(request);
  if (profileResult instanceof NextResponse) return profileResult;
  const { user, profile } = profileResult;

  const body = await request.json();
  const { title, content, language, published } = body;

  if (!title) return badRequest('title is required');

  // Admin stories auto-publish; non-admin stories default to unpublished (pending review)
  const isAdmin = profile.role === 'admin' || profile.is_admin === true;
  const storyPublished = published !== undefined
    ? (isAdmin ? published : false)  // Non-admins cannot force-publish
    : isAdmin;                        // Default: true for admins, false for others

  const { data, error } = await supabaseAdmin
    .from('stories')
    .insert({
      title,
      content: content ?? null,
      language: language ?? null,
      created_by: user.id,
      published: storyPublished,
    })
    .select()
    .single();

  if (error) return serverError('Database error', error.message);

  // Fire-and-forget notification
  void (async () => {
    try {
      await supabaseAdmin.from('notifications').insert({
        type: 'story_submission',
        title: isAdmin ? 'New Story Published' : 'New Story Pending Review',
        message: `"${data.title}" was submitted by ${profile.full_name}`,
        metadata: {
          storyId: data.id,
          storyTitle: data.title,
          authorId: user.id,
          authorName: profile.full_name,
          published: storyPublished,
        },
      });
    } catch { /* non-blocking */ }
  })();

  revalidateStories();
  return NextResponse.json(data, { status: 201 });
}

