import { PulseSkeleton, CardSkeleton } from '@/app/components/Skeleton';

export default function DashboardLoading() {
  return (
    <main className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-12 md:py-16">
      {/* Header */}
      <header className="mb-12 text-center">
        <div className="h-10 bg-gray-200/70 dark:bg-zinc-800/70 rounded-lg w-72 mx-auto mb-4 animate-pulse" />
        <div className="h-5 bg-gray-200/50 dark:bg-zinc-800/50 rounded-lg w-96 mx-auto animate-pulse" />
      </header>

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
        {[...Array(4)].map((_, i) => (
          <PulseSkeleton key={i} className="h-24" />
        ))}
      </div>

      {/* Quick links */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-12">
        {[...Array(5)].map((_, i) => (
          <PulseSkeleton key={i} className="h-20" />
        ))}
      </div>

      {/* Main content area */}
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
