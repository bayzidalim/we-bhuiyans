import { PulseSkeleton } from '@/app/components/Skeleton';

export default function RecipeDetailLoading() {
  return (
    <main className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-12 md:py-20">
      {/* Photo */}
      <div className="aspect-[4/3] bg-gray-200/70 dark:bg-zinc-800/70 rounded-2xl mb-8 animate-pulse" />

      {/* Title and meta */}
      <div className="mb-8">
        <div className="h-8 bg-gray-200/70 dark:bg-zinc-800/70 rounded-lg w-2/3 mb-4 animate-pulse" />
        <div className="h-4 bg-gray-200/50 dark:bg-zinc-800/50 rounded-lg w-1/3 mb-4 animate-pulse" />
        <div className="flex gap-3 mb-4">
          <PulseSkeleton className="h-6 w-20 rounded-full" />
          <PulseSkeleton className="h-6 w-24 rounded-full" />
        </div>
      </div>

      {/* Description */}
      <div className="space-y-2 mb-12">
        <div className="h-4 bg-gray-200/50 dark:bg-zinc-800/50 rounded-lg w-full animate-pulse" />
        <div className="h-4 bg-gray-200/50 dark:bg-zinc-800/50 rounded-lg w-5/6 animate-pulse" />
      </div>

      {/* Two columns: ingredients + instructions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-3">
          <div className="h-6 bg-gray-200/70 dark:bg-zinc-800/70 rounded-lg w-32 mb-4 animate-pulse" />
          {[...Array(5)].map((_, i) => (
            <PulseSkeleton key={i} className="h-4 w-full rounded" />
          ))}
        </div>
        <div className="space-y-3">
          <div className="h-6 bg-gray-200/70 dark:bg-zinc-800/70 rounded-lg w-40 mb-4 animate-pulse" />
          {[...Array(4)].map((_, i) => (
            <PulseSkeleton key={i} className="h-4 w-full rounded" />
          ))}
        </div>
      </div>
    </main>
  );
}
