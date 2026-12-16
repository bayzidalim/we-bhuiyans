'use client';

import React from 'react';

// Reusable Pulse Wrapper
export function PulseSkeleton({ className, children }: { className?: string; children?: React.ReactNode }) {
  return (
    <div className={`animate-pulse bg-gray-200/60 dark:bg-zinc-800/60 rounded ${className || ''}`}>
      {children ? <div className="opacity-0">{children}</div> : null}
    </div>
  );
}

// Media / Album Card Skeleton
export function CardSkeleton() {
  return (
    <div className="bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-sm animate-pulse">
      {/* Visual aspect block */}
      <div className="aspect-video bg-gray-200/70 dark:bg-zinc-800/70" />
      <div className="p-5 space-y-3">
        {/* Title */}
        <div className="h-5 bg-gray-200/80 dark:bg-zinc-800/80 rounded-md w-2/3" />
        {/* Subtitle / Description */}
        <div className="space-y-2">
          <div className="h-3.5 bg-gray-200/50 dark:bg-zinc-800/50 rounded-md w-full" />
          <div className="h-3.5 bg-gray-200/50 dark:bg-zinc-800/50 rounded-md w-4/5" />
        </div>
        {/* Metadata Footer */}
        <div className="pt-2 h-3.5 bg-gray-200/40 dark:bg-zinc-800/40 rounded-md w-1/4" />
      </div>
    </div>
  );
}

// List Item Skeleton (used for stories, updates feed, etc.)
export function StoryListSkeleton() {
  return (
    <div className="bg-white dark:bg-zinc-900 p-6 border border-gray-100 dark:border-zinc-800 rounded-2xl shadow-sm space-y-4 animate-pulse">
      <div className="flex gap-4">
        {/* Circle avatar placeholder */}
        <div className="w-12 h-12 bg-gray-200/70 dark:bg-zinc-800/70 rounded-full shrink-0" />
        <div className="flex-1 space-y-3 min-w-0">
          <div className="flex justify-between items-center">
            {/* Display name */}
            <div className="h-5 bg-gray-200/80 dark:bg-zinc-800/80 rounded-md w-1/3" />
            {/* Timestamp */}
            <div className="h-3.5 bg-gray-200/50 dark:bg-zinc-800/50 rounded-md w-20" />
          </div>
          {/* Tag / Badge */}
          <div className="h-4 bg-gray-200/60 dark:bg-zinc-800/60 rounded-md w-16" />
        </div>
      </div>
      {/* Content lines */}
      <div className="space-y-2 pt-2">
        <div className="h-4 bg-gray-200/50 dark:bg-zinc-800/50 rounded-md w-full" />
        <div className="h-4 bg-gray-200/50 dark:bg-zinc-800/50 rounded-md w-full" />
        <div className="h-4 bg-gray-200/50 dark:bg-zinc-800/50 rounded-md w-3/4" />
      </div>
    </div>
  );
}
