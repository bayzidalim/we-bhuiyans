import { unstable_cache } from 'next/cache';
import { supabaseAdmin } from '@/app/lib/supabaseServer';
import { Story, StoryImage } from '@/app/types/archive';
import StoryCard from './StoryCard';
import StorySubmitForm from './StorySubmitForm';

// The page reads `searchParams` (q/language) and filters in memory, so it is
// rendered per request. Cache the underlying published-stories query so the
// request no longer pays a ~250ms round trip to Supabase (ap-south-1) and the
// download of every story body on each visit.
const getPublishedStories = unstable_cache(
  async () => {
    const { data, error } = await supabaseAdmin
      .from('stories')
      .select(`
        id, title, content, language, published, created_at, updated_at,
        story_images ( id, secure_url, width, height, caption, created_at )
      `)
      .eq('published', true)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('[stories/page] Failed to fetch stories from Supabase:', error);
    }
    return data ?? [];
  },
  ['published-stories'],
  { revalidate: 300, tags: ['stories'] }
);

interface StoryRow {
  id: string;
  title: string;
  content: string | null;
  language: string | null;
  published: boolean;
  created_at: string;
  updated_at: string | null;
  story_images?: StoryImage[] | null;
}

function getExcerpt(content: string | null) {
  if (!content) return null;
  return content.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim().slice(0, 220);
}

function languageLabel(language?: string | null) {
  if (language === 'bn') return 'Bangla';
  if (language === 'mixed') return 'Mixed';
  return 'English';
}

export default async function StoriesPage({
  searchParams,
}: {
  searchParams?: Promise<{ q?: string; language?: string }>;
}) {
  const params = await searchParams;
  const queryText = params?.q?.trim() ?? '';
  const language = params?.language ?? 'all';

  const data = await getPublishedStories();

  const stories: Story[] = (data as StoryRow[])
    .filter((s) => {
      const matchesLanguage = language === 'all' || s.language === language;
      const haystack = `${s.title} ${s.content ?? ''}`.toLowerCase();
      const matchesQuery = !queryText || haystack.includes(queryText.toLowerCase());
      return matchesLanguage && matchesQuery;
    })
    .map((s) => ({
    id: s.id,
    title: s.title,
    content: s.content ?? '',
    excerpt: getExcerpt(s.content),
    language: s.language,
    published: s.published,
    created_at: s.created_at,
    updated_at: s.updated_at,
    image_count: s.story_images?.length ?? 0,
    cover_image: s.story_images?.[0] ?? null,
  }));

  const languages = Array.from(
    new Set(((data ?? []) as StoryRow[]).map((s) => s.language ?? 'en'))
  );

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="text-center space-y-2">
        <h1 className="text-4xl font-serif font-bold text-gray-900 dark:text-white tracking-tight">
          Family Stories
        </h1>
        <p className="text-gray-500 dark:text-zinc-400 text-sm leading-relaxed">
          Memories, histories, and tales passed down through generations.
        </p>
      </div>

      <form className="grid grid-cols-1 sm:grid-cols-[1fr_180px_auto] gap-3 bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-2xl p-3 shadow-sm">
        <label className="sr-only" htmlFor="story-search">Search stories</label>
        <input
          id="story-search"
          name="q"
          defaultValue={queryText}
          placeholder="Search stories"
          className="w-full rounded-xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-4 py-2.5 text-sm text-gray-900 dark:text-white outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-950"
        />
        <label className="sr-only" htmlFor="story-language">Language</label>
        <select
          id="story-language"
          name="language"
          defaultValue={language}
          className="rounded-xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-3 py-2.5 text-sm text-gray-700 dark:text-zinc-200 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-950"
        >
          <option value="all">All languages</option>
          {languages.map((value) => (
            <option key={value} value={value}>
              {languageLabel(value)}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
        >
          Search
        </button>
      </form>

      {/* Story Submission Form — visible to logged-in users only */}
      <StorySubmitForm />

      {stories.length === 0 ? (
        <div className="max-w-sm mx-auto text-center py-16 px-8 bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-3xl shadow-xl space-y-5 animate-fade-scale">
          <div className="w-20 h-20 bg-orange-50 dark:bg-orange-950/30 rounded-full flex items-center justify-center mx-auto text-orange-500 dark:text-orange-400">
            <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
            </svg>
          </div>
          <div className="space-y-1.5">
            <h2 className="text-xl font-serif font-semibold text-gray-900 dark:text-white">
              No Stories Found
            </h2>
            <p className="text-sm text-gray-500 dark:text-zinc-400 leading-relaxed">
              Published family stories will appear here when they match the current filters.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {stories.map((story) => (
            <StoryCard key={story.id} story={story} />
          ))}
        </div>
      )}
    </main>
  );
}
