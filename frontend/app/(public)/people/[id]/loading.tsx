import { PulseSkeleton, CardSkeleton } from '@/app/components/Skeleton';

export default function PersonProfileLoading() {
  return (
    <main className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-12 md:py-20">
      {/* Profile header */}
      <div className="text-center mb-12">
        <div className="w-24 h-24 rounded-full bg-gray-200/70 dark:bg-zinc-800/70 mx-auto mb-4 animate-pulse" />
        <div className="h-8 bg-gray-200/70 dark:bg-zinc-800/70 rounded-lg w-48 mx-auto mb-3 animate-pulse" />
        <div className="h-4 bg-gray-200/50 dark:bg-zinc-800/50 rounded-lg w-32 mx-auto animate-pulse" />
      </div>

      {/* Content cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <CardSkeleton />
        <CardSkeleton />
      </div>
    </main>
  );
}
