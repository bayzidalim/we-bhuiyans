import { StoryListSkeleton } from '@/app/components/Skeleton';

export default function TimelineLoading() {
  return (
    <main className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-12 md:py-20">
      {/* Header */}
      <header className="mb-12 text-center">
        <div className="h-4 bg-gray-200/70 dark:bg-zinc-800/70 rounded-full w-40 mx-auto mb-6 animate-pulse" />
        <div className="h-12 bg-gray-200/70 dark:bg-zinc-800/70 rounded-lg w-72 mx-auto mb-6 animate-pulse" />
        <div className="h-5 bg-gray-200/50 dark:bg-zinc-800/50 rounded-lg w-96 mx-auto animate-pulse" />
      </header>

      {/* Timeline items */}
      <div className="max-w-3xl mx-auto space-y-6">
        {[...Array(5)].map((_, i) => (
          <StoryListSkeleton key={i} />
        ))}
      </div>
    </main>
  );
}
