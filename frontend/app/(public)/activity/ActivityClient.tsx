'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { fetchActivityFeed } from '@/app/lib/api';
import { ActivityItem } from '@/app/types/archive';
import { StoryListSkeleton } from '@/app/components/Skeleton';
import { useAuth } from '@/app/context/AuthContext';

const ITEMS_PER_PAGE = 15;

export default function ActivityClient() {
  const { user, profile, loading: authLoading } = useAuth();
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [offset, setOffset] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const fetchActivities = useCallback(async (currentOffset: number, reset = false) => {
    try {
      setError(null);

      if (reset) {
        setLoading(true);
      } else {
        setLoadingMore(true);
      }

      const data = await fetchActivityFeed({ 
        limit: ITEMS_PER_PAGE, 
        offset: currentOffset 
      });

      const typedData = data as ActivityItem[];

      if (reset) {
        setActivities(typedData);
        setOffset(typedData.length);
      } else {
        setActivities(prev => [...prev, ...typedData]);
        setOffset(prev => prev + typedData.length);
      }

      setHasMore(typedData.length >= ITEMS_PER_PAGE);
    } catch (err) {
      console.error('Failed to load activities:', err);
      setError(err instanceof Error ? err.message : 'Unable to load family updates.');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;

    if (!user || !profile) {
      setLoading(false);
      setActivities([]);
      setOffset(0);
      setHasMore(false);
      return;
    }

    fetchActivities(0, true);
  }, [authLoading, user, profile, fetchActivities]);

  async function loadActivities(reset = false) {
    const currentOffset = reset ? 0 : offset;
    await fetchActivities(currentOffset, reset);
  }

  const renderSignedOutState = () => (
    <div className="max-w-sm mx-auto text-center py-16 px-8 bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-2xl shadow-sm space-y-5 animate-fade-scale">
      <div className="w-16 h-16 bg-indigo-50 dark:bg-indigo-950/50 rounded-full flex items-center justify-center mx-auto text-indigo-600 dark:text-indigo-400">
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.6} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
        </svg>
      </div>
      <div className="space-y-1.5">
        <h2 className="text-xl font-serif font-semibold text-gray-900 dark:text-white">
          Sign in to view updates
        </h2>
        <p className="text-sm text-gray-500 dark:text-zinc-400 leading-relaxed">
          Family updates include member activity and shared moments, so they are available to signed-in family members.
        </p>
      </div>
      <Link
        href="/auth"
        className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
      >
        Sign In
      </Link>
    </div>
  );

  const renderMissingProfileState = () => (
    <div className="max-w-sm mx-auto text-center py-16 px-8 bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-2xl shadow-sm space-y-4 animate-fade-scale">
      <h2 className="text-xl font-serif font-semibold text-gray-900 dark:text-white">
        Member profile required
      </h2>
      <p className="text-sm text-gray-500 dark:text-zinc-400 leading-relaxed">
        Your account is signed in, but it is not linked to a family member profile yet.
      </p>
    </div>
  );

  const renderActivity = (activity: ActivityItem) => {
    const timestamp = new Date(activity.created_at).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    const data = activity.data;

    const itemBase = "bg-white dark:bg-zinc-900 border-b border-gray-100 dark:border-zinc-800 last:border-0 hover:bg-gray-50/60 dark:hover:bg-zinc-800/40 transition-colors";
    const avatarBase = "w-12 h-12 flex items-center justify-center text-lg font-serif rounded-full border shrink-0";

    switch (activity.type) {
      case 'tree_person':
        if (data.type !== 'tree_person') return null;
        return (
          <div key={activity.id} className={`p-5 ${itemBase}`}>
            <div className="flex items-start gap-4">
              <div className={`${avatarBase} bg-indigo-50 dark:bg-indigo-950/50 border-indigo-100 dark:border-indigo-900/50 text-indigo-600 dark:text-indigo-400`}>
                {data.full_name.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between mb-1 gap-2">
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-white font-serif truncate">
                    {data.full_name}
                  </h3>
                  <time className="text-xs text-gray-500 dark:text-zinc-400 font-medium shrink-0">{timestamp}</time>
                </div>
                <p className="text-sm text-gray-500 dark:text-zinc-400">
                  Added to family tree.{' '}
                  <span className="text-gray-400 dark:text-zinc-500">Born {data.birth_year || 'Unknown'}.</span>
                </p>
                <span className="mt-1.5 inline-block px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900/40">
                  Family Tree
                </span>
              </div>
            </div>
          </div>
        );

      case 'platform_member':
        if (data.type !== 'platform_member') return null;
        return (
          <Link href={`/profile/${data.member_id}`} key={activity.id} className={`block p-5 ${itemBase}`}>
            <div className="flex items-start gap-4">
              <div className={`${avatarBase} bg-emerald-50 dark:bg-emerald-950/50 border-emerald-100 dark:border-emerald-900/50 text-emerald-600 dark:text-emerald-400`}>
                {data.full_name.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between mb-1 gap-2">
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-white font-serif truncate">
                    {data.full_name}
                  </h3>
                  <time className="text-xs text-gray-500 dark:text-zinc-400 font-medium shrink-0">{timestamp}</time>
                </div>
                <p className="text-sm text-gray-500 dark:text-zinc-400">Joined family portal.</p>
                <span className="mt-1.5 inline-block px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/40">
                  New Member
                </span>
              </div>
            </div>
          </Link>
        );

      case 'post':
        if (data.type !== 'post') return null;
        return (
          <Link href={`/profile/${data.member_id}`} key={activity.id} className={`block p-5 ${itemBase}`}>
            <div className="flex items-start gap-4">
              <div className={`${avatarBase} bg-orange-50 dark:bg-orange-950/50 border-orange-100 dark:border-orange-900/50 text-orange-500 dark:text-orange-400 text-xl`}>
                ✍
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between mb-1.5 gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white font-serif truncate">
                      {data.member_name}
                    </h3>
                    <span className={`shrink-0 px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider border ${
                      data.post_type === 'memory'
                        ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-100 dark:border-amber-900/40'
                        : data.post_type === 'announcement'
                        ? 'bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-400 border-violet-100 dark:border-violet-900/40'
                        : 'bg-gray-50 dark:bg-zinc-800 text-gray-600 dark:text-zinc-400 border-gray-100 dark:border-zinc-700'
                    }`}>
                      {data.post_type || 'Update'}
                    </span>
                  </div>
                  <time className="text-xs text-gray-500 dark:text-zinc-400 font-medium shrink-0">{timestamp}</time>
                </div>
                <p className="text-sm text-gray-700 dark:text-zinc-300 leading-relaxed font-serif line-clamp-3">
                  {data.content || 'Posted an update'}
                </p>
                {data.media_count > 0 && (
                  <div className="mt-1.5 text-xs text-gray-500 dark:text-zinc-500 italic">
                    Included {data.media_count} {data.media_count === 1 ? 'photo' : 'photos'}
                  </div>
                )}
              </div>
            </div>
          </Link>
        );

      case 'media':
        if (data.type !== 'media') return null;
        return (
          <div key={activity.id} className={`p-5 ${itemBase}`}>
            <div className="flex items-start gap-4">
              <div className={`${avatarBase} bg-blue-50 dark:bg-blue-950/50 border-blue-100 dark:border-blue-900/50 text-blue-500 dark:text-blue-400`}>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between mb-2 gap-2">
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-white font-serif">New Photo</h3>
                  <time className="text-xs text-gray-500 dark:text-zinc-400 font-medium shrink-0">{timestamp}</time>
                </div>
                <div className="relative h-44 w-full sm:w-56 bg-gray-100 dark:bg-zinc-800 rounded-xl overflow-hidden mb-2 border border-gray-200 dark:border-zinc-700">
                  <Image
                    src={data.secure_url}
                    alt={data.caption || 'Photo'}
                    fill
                    className="object-cover"
                  />
                </div>
                {data.caption && (
                  <p className="text-sm text-gray-500 dark:text-zinc-400 italic">{data.caption}</p>
                )}
                <span className="mt-1.5 inline-block px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900/40">
                  Photo Added
                </span>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Page Header */}
      <div className="text-center space-y-2">
        <h1 className="text-4xl font-serif font-bold text-gray-900 dark:text-white tracking-tight">
          Family Updates
        </h1>
        <p className="text-gray-500 dark:text-zinc-400 text-sm leading-relaxed">
          The latest news, arrivals, and moments from our family.
        </p>
      </div>

      {authLoading || loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <StoryListSkeleton key={i} />
          ))}
        </div>
      ) : !user ? (
        renderSignedOutState()
      ) : !profile ? (
        renderMissingProfileState()
      ) : error ? (
        <div className="max-w-sm mx-auto text-center py-16 px-8 bg-white dark:bg-zinc-900 border border-red-100 dark:border-red-900/40 rounded-2xl shadow-sm space-y-4 animate-fade-scale">
          <h2 className="text-xl font-serif font-semibold text-gray-900 dark:text-white">
            Updates could not load
          </h2>
          <p className="text-sm text-gray-500 dark:text-zinc-400 leading-relaxed">
            {error}
          </p>
          <button
            onClick={() => loadActivities(true)}
            className="inline-flex items-center justify-center rounded-xl border border-gray-200 dark:border-zinc-700 px-5 py-2.5 text-sm font-semibold text-gray-700 dark:text-zinc-300 transition-colors hover:bg-gray-50 dark:hover:bg-zinc-800 cursor-pointer"
          >
            Try Again
          </button>
        </div>
      ) : activities.length === 0 ? (
        <div className="max-w-sm mx-auto text-center py-16 px-8 bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-2xl shadow-sm space-y-5 animate-fade-scale">
          <div className="w-20 h-20 bg-gray-50 dark:bg-zinc-800 rounded-full flex items-center justify-center mx-auto">
            <svg className="w-10 h-10 text-gray-300 dark:text-zinc-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
          </div>
          <div className="space-y-1.5">
            <h2 className="text-xl font-serif font-semibold text-gray-900 dark:text-white">
              No Updates Yet
            </h2>
            <p className="text-sm text-gray-500 dark:text-zinc-400 leading-relaxed">
              No family updates have been posted yet. Check back soon!
            </p>
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-2xl shadow-sm overflow-hidden animate-fade-in">
          {activities.map(renderActivity)}

          {hasMore && (
            <div className="flex justify-center p-5 border-t border-gray-100 dark:border-zinc-800 bg-gray-50/40 dark:bg-zinc-950/20">
              <button
                onClick={() => loadActivities()}
                disabled={loadingMore}
                className="px-6 py-2.5 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-gray-700 dark:text-zinc-300 font-semibold text-sm rounded-xl hover:bg-gray-50 dark:hover:bg-zinc-800 transition-colors disabled:opacity-50 flex items-center gap-2 cursor-pointer"
              >
                {loadingMore ? (
                  <>
                    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Loading…
                  </>
                ) : 'Load older updates'}
              </button>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
