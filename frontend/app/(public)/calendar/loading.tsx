import { PulseSkeleton, CardSkeleton } from '@/app/components/Skeleton';

export default function CalendarLoading() {
  return (
    <main className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-12 md:py-20">
      {/* Header */}
      <header className="mb-12 text-center">
        <div className="h-4 bg-gray-200/70 dark:bg-zinc-800/70 rounded-full w-32 mx-auto mb-6 animate-pulse" />
        <div className="h-12 bg-gray-200/70 dark:bg-zinc-800/70 rounded-lg w-64 mx-auto mb-6 animate-pulse" />
        <div className="h-5 bg-gray-200/50 dark:bg-zinc-800/50 rounded-lg w-80 mx-auto animate-pulse" />
      </header>

      {/* Month nav */}
      <div className="flex items-center justify-between mb-6">
        <PulseSkeleton className="h-6 w-36 rounded" />
        <PulseSkeleton className="h-8 w-40 rounded" />
        <PulseSkeleton className="h-6 w-36 rounded" />
      </div>

      {/* Calendar grid placeholder */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <CardSkeleton />
        </div>
        <div>
          <CardSkeleton />
        </div>
      </div>
    </main>
  );
}
