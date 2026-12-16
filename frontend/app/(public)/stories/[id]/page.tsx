import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { supabaseAdmin } from '@/app/lib/supabaseServer';
import { Story } from '@/app/types/archive';

// Statically regenerated every 5 minutes and served from the CDN. Next 16 only
// applies `revalidate` to a dynamic segment when `generateStaticParams` exists,
// so we enumerate the published story ids at build time; ids created later are
// still rendered on demand (`dynamicParams` stays true by default).
export const revalidate = 300;

export async function generateStaticParams() {
  const { data } = await supabaseAdmin
    .from('stories')
    .select('id')
    .eq('published', true)
    .limit(500);
  return (data ?? []).map((s: { id: string }) => ({ id: s.id }));
}

function storyParagraphs(content: string) {
  return content
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

export default async function StoryDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const [storyRes, imagesRes] = await Promise.all([
    supabaseAdmin
      .from('stories')
      .select('*')
      .eq('id', id)
      .eq('published', true)
      .single(),
    supabaseAdmin
    .from('story_images')
      .select('id, public_id, secure_url, width, height, caption, created_at')
      .eq('story_id', id)
      .order('created_at', { ascending: true })
  ]);

  if (storyRes.error || !storyRes.data) {
    notFound();
  }

  const story: Story = {
    ...storyRes.data,
    content: storyRes.data.content ?? '',
    images: (imagesRes.data ?? []).map((img) => ({
      id: img.id,
      public_id: img.public_id,
      secure_url: img.secure_url,
      width: img.width,
      height: img.height,
      caption: img.caption,
      created_at: img.created_at,
    })),
  };
  const paragraphs = storyParagraphs(story.content);

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="mb-6">
        <Link 
          href="/stories"
          className="inline-flex items-center text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 transition-colors"
        >
          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          Back to Stories
        </Link>
      </div>

      <article className="space-y-8">
        <header className="space-y-4 border-b border-gray-100 dark:border-zinc-800 pb-8">
          <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-gray-500 dark:text-zinc-400">
            <time>
              {new Date(story.created_at).toLocaleDateString(undefined, {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}
            </time>
            {story.language && story.language !== 'en' && (
              <span className="rounded-full border border-indigo-100 dark:border-indigo-900/60 bg-indigo-50 dark:bg-indigo-950/50 px-2.5 py-1 text-indigo-700 dark:text-indigo-300">
                {story.language === 'bn' ? 'বাংলা' : story.language}
              </span>
            )}
          </div>
          <h1 className="text-4xl sm:text-5xl font-serif font-bold text-gray-900 dark:text-white leading-tight">
            {story.title}
          </h1>
        </header>

        {story.images && story.images.length > 0 && (
          <figure className="space-y-3">
            <div className="relative aspect-[16/9] overflow-hidden rounded-2xl bg-gray-100 dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800">
              <Image
                src={story.images[0].secure_url}
                alt={story.images[0].caption || story.title}
                fill
                sizes="(max-width: 896px) 100vw, 896px"
                className="object-cover"
                priority
              />
            </div>
            {story.images[0].caption && (
              <figcaption className="text-center text-sm italic text-gray-500 dark:text-zinc-400">
                {story.images[0].caption}
              </figcaption>
            )}
          </figure>
        )}

        <div
          className="space-y-5 text-lg leading-8 text-gray-800 dark:text-zinc-200"
          dir={story.language === 'bn' ? 'rtl' : 'ltr'}
        >
          {paragraphs.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>

        {story.images && story.images.length > 1 && (
          <section className="pt-6 border-t border-gray-100 dark:border-zinc-800">
            <h2 className="text-xl font-serif font-semibold text-gray-900 dark:text-white mb-4">
              Story Images
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {story.images.slice(1).map((img) => (
              <figure key={img.id} className="rounded-xl overflow-hidden bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 shadow-sm">
                <Image
                  src={img.secure_url}
                  alt={img.caption || 'Story image'}
                  width={img.width}
                  height={img.height}
                  className="object-cover w-full h-auto"
                />
                {img.caption && (
                  <figcaption className="text-sm text-gray-500 dark:text-zinc-400 p-3 text-center italic">
                    {img.caption}
                  </figcaption>
                )}
              </figure>
              ))}
            </div>
          </section>
        )}
      </article>
    </main>
  );
}
