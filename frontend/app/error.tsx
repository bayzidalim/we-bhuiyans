'use client';

import { useEffect } from 'react';
import Link from 'next/link';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[GlobalError] Root boundary caught error:', error);
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#faf9f6] px-6 select-none-touch">
      <div className="max-w-md w-full text-center">
        {/* Soft elegant glass card */}
        <div className="card-soft-border p-8 md:p-12 bg-white/80 backdrop-blur-md shadow-lg border border-gray-100 flex flex-col items-center">
          <div className="w-16 h-16 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center mb-6 animate-fade-scale">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          
          <h1 className="text-3xl font-serif font-semibold text-gray-900 mb-3 tracking-tight">
            Something went wrong
          </h1>
          <p className="text-gray-500 mb-8 text-sm md:text-base font-light leading-relaxed">
            An unexpected error occurred in our digital sanctuary. Our developers have been notified.
          </p>

          <div className="w-full space-y-3">
            <button
              onClick={() => reset()}
              className="w-full inline-flex justify-center items-center px-6 py-3 border border-transparent text-sm font-medium rounded-full text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors shadow-sm cursor-pointer"
            >
              Try Again
            </button>
            <Link
              href="/"
              className="w-full inline-flex justify-center items-center px-6 py-3 border border-gray-200 text-sm font-medium rounded-full text-gray-700 bg-white hover:bg-gray-50 transition-colors"
            >
              Go Home
            </Link>
          </div>
        </div>
        <p className="mt-8 text-xs text-gray-400 font-light">
          We Bhuiyans Family Archive &copy; {new Date().getFullYear()}
        </p>
      </div>
    </div>
  );
}
