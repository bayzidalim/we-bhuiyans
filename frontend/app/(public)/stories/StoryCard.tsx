// Story Card Component
import Link from 'next/link';
import Image from 'next/image';
import { Story } from '@/app/types/archive';

export default function StoryCard({ story }: { story: Story }) {
  const excerpt = story.excerpt || story.content?.slice(0, 200);
  const language = story.language || 'en';

  return (
    <Link
      href={`/stories/${story.id}`}
      className="group grid h-full grid-rows-[auto_1fr_auto] bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-2xl shadow-sm hover:shadow-md dark:hover:shadow-zinc-900/60 hover:-translate-y-0.5 transition-all duration-300 overflow-hidden"
    >
      <div className="aspect-[16/9] relative bg-gray-100 dark:bg-zinc-950 overflow-hidden">
        {story.cover_image ? (
          <Image
            src={story.cover_image.secure_url}
            alt={story.cover_image.caption || story.title}
            fill
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="h-full w-full flex items-center justify-center text-gray-300 dark:text-zinc-700">
            <svg className="h-12 w-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
            </svg>
          </div>
        )}
        {story.image_count ? (
          <span className="absolute bottom-3 right-3 rounded-full bg-black/65 px-2.5 py-1 text-xs font-medium text-white">
            {story.image_count} image{story.image_count === 1 ? '' : 's'}
          </span>
        ) : null}
      </div>

      <div className="p-6 space-y-3">
        {story.language && story.language !== 'en' && (
          <span className="inline-block px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest rounded bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900/50">
            {story.language === 'bn' ? 'বাংলা' : story.language}
          </span>
        )}

        <h2 className="text-xl font-serif font-semibold text-gray-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors leading-snug">
          {story.title}
        </h2>

        {excerpt && (
          <p
            className="text-sm text-gray-500 dark:text-zinc-400 leading-relaxed line-clamp-3"
            dir={language === 'bn' ? 'rtl' : 'ltr'}
          >
            {excerpt}
          </p>
        )}
      </div>

      <div className="flex items-center justify-between px-6 pb-5 pt-1">
        <time className="text-xs text-gray-500 dark:text-zinc-500 font-medium">
          {new Date(story.created_at).toLocaleDateString(undefined, {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          })}
        </time>
        <span className="text-xs font-semibold text-indigo-500 dark:text-indigo-400 group-hover:underline underline-offset-2">
          Read
        </span>
      </div>

      <div className="h-0.5 w-0 group-hover:w-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-500" />
    </Link>
  );
}
