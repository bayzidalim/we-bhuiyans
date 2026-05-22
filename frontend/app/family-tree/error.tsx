'use client';

import { useEffect } from 'react';
import Link from 'next/link';

export default function FamilyTreeError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[FamilyTreeError] Caught error:', error);
  }, [error]);

  return (
    <div className="min-h-[60vh] flex items-center justify-center px-6">
      <div className="max-w-md w-full text-center">
        <div className="card-soft-border p-8 bg-white shadow-sm border border-gray-100 flex flex-col items-center">
          <div className="w-12 h-12 rounded-full bg-red-50 text-red-500 flex items-center justify-center mb-4">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="10" strokeWidth={1.5} />
              <path strokeLinecap="round" strokeWidth={1.5} d="M12 8v4m0 4h.01" />
            </svg>
          </div>
          
          <h2 className="text-2xl font-serif font-semibold text-gray-900 mb-2">
            Failed to load Family Tree
          </h2>
          <p className="text-gray-500 mb-6 text-sm font-light leading-relaxed">
            There was an error generating the lineage connections. Please try reloading the interactive chart.
          </p>

          <div className="w-full flex flex-col sm:flex-row gap-3">
            <button
              onClick={() => reset()}
              className="flex-1 inline-flex justify-center items-center px-4 py-2 text-sm font-medium rounded-full text-white bg-indigo-600 hover:bg-indigo-700 transition-colors shadow-sm cursor-pointer"
            >
              Try Again
            </button>
            <Link
              href="/"
              className="flex-1 inline-flex justify-center items-center px-4 py-2 border border-gray-200 text-sm font-medium rounded-full text-gray-700 bg-white hover:bg-gray-50 transition-colors"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
