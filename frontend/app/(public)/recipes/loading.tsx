import { PulseSkeleton, CardSkeleton } from '@/app/components/Skeleton';

export default function RecipesLoading() {
  return (
    <main className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-12 md:py-20">
      {/* Header */}
      <header className="mb-12 md:mb-16 text-center max-w-3xl mx-auto">
        <div className="h-4 bg-gray-200/70 dark:bg-zinc-800/70 rounded-full w-48 mx-auto mb-6 animate-pulse" />
        <div className="h-12 bg-gray-200/70 dark:bg-zinc-800/70 rounded-lg w-64 mx-auto mb-6 animate-pulse" />
        <div className="h-5 bg-gray-200/50 dark:bg-zinc-800/50 rounded-lg w-96 mx-auto animate-pulse" />
      </header>

      {/* Stats */}
      <div className="mb-12 flex justify-center">
        <PulseSkeleton className="h-20 w-48" />
      </div>

      {/* Recipe grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {[...Array(6)].map((_, i) => (
          <CardSkeleton key={i} />
        ))}
      </div>
    </main>
  );
}
