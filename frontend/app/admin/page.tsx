'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { fetchAdminAPI, fetchNotifications, markNotificationRead, markAllNotificationsRead, Notification } from '../lib/api';
import { useToast } from '../context/ToastContext';

interface MemberStats {
  treeTotal: number;
  platformTotal: number;
  loading: boolean;
}

export default function AdminDashboard() {
  const router = useRouter();
  const { success: toastSuccess, error: toastError } = useToast();
  const [memberStats, setMemberStats] = useState<MemberStats>({ treeTotal: 0, platformTotal: 0, loading: true });
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifLoading, setNotifLoading] = useState(true);
  const [notifError, setNotifError] = useState<string | null>(null);
  const [highlightNotif, setHighlightNotif] = useState(false);
  const [markingAllRead, setMarkingAllRead] = useState(false);

  // Fetch member counts on load
  useEffect(() => {
    async function loadStats() {
      try {
        const [treePeople, platformMembers] = await Promise.all([
            fetchAdminAPI('/members'),
            fetchAdminAPI('/platform-members')
        ]);
        setMemberStats({ 
            treeTotal: Array.isArray(treePeople) ? treePeople.length : 0, 
            platformTotal: Array.isArray(platformMembers) ? platformMembers.length : 0,
            loading: false 
        });
      } catch (err) {
        console.error('Failed to fetch stats:', err);
        setMemberStats({ treeTotal: 0, platformTotal: 0, loading: false });
      }
    }
    async function loadNotifications() {
      try {
        const data = await fetchNotifications({ limit: 20 });
        setNotifications(data.notifications ?? []);
        setUnreadCount(data.pagination.unread);
        setNotifLoading(false);
      } catch (err) {
        console.error('Failed to fetch notifications:', err);
        setNotifError((err as Error).message);
        setNotifications([]);
        setNotifLoading(false);
      }
    }
    loadStats();
    loadNotifications();
  }, []);

  // Handle URL hash anchor scrolling & visual highlighting
  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.hash === '#notifications') {
      const el = document.getElementById('notifications');
      if (el) {
        setTimeout(() => {
          el.scrollIntoView({ behavior: 'smooth' });
          setHighlightNotif(true);
          setTimeout(() => {
            setHighlightNotif(false);
          }, 2500);
        }, 300);
      }
    }
  }, []);

  // Get icon based on notification type
  const getNotificationIcon = (type: Notification['type']) => {
    switch (type) {
      case 'guest_signup':
        return (
          <svg className="w-4 h-4 text-blue-500 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
          </svg>
        );
      case 'story_submission':
        return (
          <svg className="w-4 h-4 text-purple-500 dark:text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
          </svg>
        );
      case 'media_upload':
        return (
          <svg className="w-4 h-4 text-green-500 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        );
      default:
        return (
          <svg className="w-4 h-4 text-gray-400 dark:text-zinc-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
          </svg>
        );
    }
  };

  // Format relative time
  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  // Handle notification click
  const handleNotificationClick = async (notification: Notification) => {
    if (!notification.is_read) {
      // Optimistic update
      setNotifications(prev =>
        prev.map(n => (n.id === notification.id ? { ...n, is_read: true } : n))
      );
      setUnreadCount(prev => Math.max(0, prev - 1));

      try {
        await markNotificationRead(notification.id);
      } catch (err) {
        setNotifications(prev =>
          prev.map(n => (n.id === notification.id ? { ...n, is_read: false } : n))
        );
        setUnreadCount(prev => prev + 1);
        toastError('Failed to mark notification as read');
      }
    }

    // Navigate based on notification type
    const { metadata } = notification;
    switch (notification.type) {
      case 'guest_signup':
        router.push('/admin/members');
        break;
      case 'story_submission':
        router.push('/admin/stories');
        break;
      case 'media_upload':
        if (metadata?.albumId) {
          router.push(`/admin/media?album=${metadata.albumId}`);
        } else {
          router.push('/admin/media');
        }
        break;
      default:
        router.push('/admin');
    }
  };

  // Handle mark all as read
  const handleMarkAllRead = async () => {
    setMarkingAllRead(true);
    const previousNotifications = notifications;
    const previousUnread = unreadCount;
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    setUnreadCount(0);

    try {
      const result = await markAllNotificationsRead();
      toastSuccess(result.updated > 0
        ? `Marked ${result.updated} notification${result.updated !== 1 ? 's' : ''} as read`
        : 'All caught up!'
      );
    } catch (err) {
      setNotifications(previousNotifications);
      setUnreadCount(previousUnread);
      toastError('Failed to mark all as read');
    } finally {
      setMarkingAllRead(false);
    }
  };


  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-zinc-900 p-8 rounded-lg shadow-sm border border-gray-100 dark:border-zinc-800">
        <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-4">Admin Dashboard</h2>
        <p className="text-gray-600 dark:text-zinc-400">
          Manage archive data. The public family tree is served from the static JSON file at <code className="bg-gray-100 dark:bg-zinc-800 text-gray-700 dark:text-zinc-300 px-1 rounded">frontend/public/data/familyTree.json</code>.
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-zinc-900 p-6 rounded-lg shadow-sm border border-gray-100 dark:border-zinc-800">
          <h3 className="text-sm font-medium text-gray-500 dark:text-zinc-400">Tree People</h3>
          <p className="text-2xl font-bold text-gray-900 dark:text-white mt-2">
            {memberStats.loading ? '...' : memberStats.treeTotal}
          </p>
        </div>
        <div className="bg-white dark:bg-zinc-900 p-6 rounded-lg shadow-sm border border-gray-100 dark:border-zinc-800">
          <h3 className="text-sm font-medium text-gray-500 dark:text-zinc-400">Social Members</h3>
          <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400 mt-2">
            {memberStats.loading ? '...' : memberStats.platformTotal}
          </p>
        </div>
        <div className="bg-white dark:bg-zinc-900 p-6 rounded-lg shadow-sm border border-gray-100 dark:border-zinc-800">
          <h3 className="text-sm font-medium text-gray-500 dark:text-zinc-400">System Status</h3>
          <p className="text-2xl font-bold text-green-600 dark:text-green-400 mt-2">Active</p>
        </div>
      </div>

      {/* Static Tree Notice */}
      <div className="bg-white dark:bg-zinc-900 p-8 rounded-lg shadow-sm border border-gray-100 dark:border-zinc-800">
        <div>
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white">Static Family Tree</h3>
          <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1">
            Public tree updates are made by editing the static JSON file and redeploying the frontend. The admin dashboard does not publish or connect platform members to tree nodes.
          </p>
        </div>

        {/* Notifications Section */}
        <div 
          id="notifications" 
          className={`mt-6 scroll-mt-28 p-5 rounded-xl border transition-all duration-1000 ${
            highlightNotif 
              ? 'bg-indigo-50/50 dark:bg-indigo-950/20 border-indigo-200 dark:border-indigo-800 shadow-sm scale-[1.01]' 
              : 'bg-gray-50/50 dark:bg-zinc-950/30 border-gray-200/50 dark:border-zinc-800'
          }`}
        >
          {/* Notification Section Header */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <h4 className="text-md font-semibold text-gray-800 dark:text-white">Admin Notifications</h4>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-indigo-100 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 rounded-md">
                  {unreadCount} unread
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                disabled={markingAllRead}
                className="text-xs text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 font-medium transition-colors disabled:opacity-50 cursor-pointer"
              >
                {markingAllRead ? 'Marking...' : 'Mark all as read'}
              </button>
            )}
          </div>

          {notifLoading ? (
            <div className="flex items-center gap-3 py-6 justify-center">
              <svg className="animate-spin h-5 w-5 text-gray-400 dark:text-zinc-500" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              <p className="text-sm text-gray-500 dark:text-zinc-400">Loading notifications...</p>
            </div>
          ) : notifError ? (
            <div className="text-center py-6">
              <p className="text-sm text-red-600 dark:text-red-400">Error loading notifications: {notifError}</p>
            </div>
          ) : notifications.length === 0 ? (
            <div className="text-center py-8">
              <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-gray-100 dark:bg-zinc-800 flex items-center justify-center">
                <svg className="w-6 h-6 text-gray-300 dark:text-zinc-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
              </div>
              <p className="text-sm font-medium text-gray-500 dark:text-zinc-400">No notifications available.</p>
              <p className="text-xs text-gray-400 dark:text-zinc-500 mt-1">Notifications appear when members sign up, stories are submitted, or media is uploaded.</p>
            </div>
          ) : (
            <ul className="space-y-1 max-h-80 overflow-y-auto">
              {notifications.map((n) => (
                <li key={n.id}>
                  <button
                    onClick={() => handleNotificationClick(n)}
                    className={`w-full flex items-start gap-3 p-3 rounded-lg text-left transition-colors duration-150 cursor-pointer ${
                      !n.is_read
                        ? 'bg-indigo-50/60 dark:bg-indigo-950/15 hover:bg-indigo-50 dark:hover:bg-indigo-950/25 border border-indigo-100/50 dark:border-indigo-900/30'
                        : 'bg-white dark:bg-zinc-900/50 hover:bg-gray-50 dark:hover:bg-zinc-800/50 border border-transparent'
                    }`}
                  >
                    <div className="flex-shrink-0 mt-0.5 p-1.5 rounded-lg bg-gray-100 dark:bg-zinc-800">
                      {getNotificationIcon(n.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className={`text-sm leading-snug ${!n.is_read ? 'font-semibold text-gray-900 dark:text-white' : 'font-medium text-gray-700 dark:text-zinc-300'}`}>
                          {n.title}
                        </p>
                        {!n.is_read && (
                          <span className="w-2 h-2 bg-indigo-500 dark:bg-indigo-400 rounded-full flex-shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-gray-500 dark:text-zinc-400 truncate mt-0.5">{n.message}</p>
                      <p className="text-[11px] text-gray-400 dark:text-zinc-500 mt-1">{formatTime(n.created_at)}</p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
