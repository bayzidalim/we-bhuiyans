'use client';

import { useState, useEffect } from 'react';
import { fetchAdminAPI, fetchNotifications, Notification } from '../lib/api';

interface MemberStats {
  treeTotal: number;
  platformTotal: number;
  loading: boolean;
}

export default function AdminDashboard() {
  const [memberStats, setMemberStats] = useState<MemberStats>({ treeTotal: 0, platformTotal: 0, loading: true });
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [notifLoading, setNotifLoading] = useState(true);
  const [notifError, setNotifError] = useState<string | null>(null);
  const [highlightNotif, setHighlightNotif] = useState(false);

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
        const data = await fetchNotifications();
        setNotifications(data.notifications ?? []);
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


  return (
    <div className="space-y-6">
      <div className="bg-white p-8 rounded-lg shadow-sm border border-gray-100">
        <h2 className="text-2xl font-bold text-gray-800 mb-4">Admin Dashboard</h2>
        <p className="text-gray-600">
          Manage archive data. The public family tree is served from the static JSON file at <code className="bg-gray-100 px-1 rounded">frontend/public/data/familyTree.json</code>.
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
          <h3 className="text-sm font-medium text-gray-500">Tree People</h3>
          <p className="text-2xl font-bold text-gray-900 mt-2">
            {memberStats.loading ? '...' : memberStats.treeTotal}
          </p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
          <h3 className="text-sm font-medium text-gray-500">Social Members</h3>
          <p className="text-2xl font-bold text-indigo-600 mt-2">
            {memberStats.loading ? '...' : memberStats.platformTotal}
          </p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
          <h3 className="text-sm font-medium text-gray-500">System Status</h3>
          <p className="text-2xl font-bold text-green-600 mt-2">Active</p>
        </div>
      </div>

      {/* Static Tree Notice */}
      <div className="bg-white p-8 rounded-lg shadow-sm border border-gray-100">
        <div>
          <h3 className="text-lg font-semibold text-gray-800">Static Family Tree</h3>
          <p className="text-sm text-gray-500 mt-1">
            Public tree updates are made by editing the static JSON file and redeploying the frontend. The admin dashboard does not publish or connect platform members to tree nodes.
          </p>
        </div>

        {/* Notifications Section */}
        <div 
          id="notifications" 
          className={`mt-6 scroll-mt-28 p-4 rounded-xl border transition-all duration-1000 ${
            highlightNotif 
              ? 'bg-indigo-50/50 border-indigo-200 shadow-sm scale-[1.01]' 
              : 'bg-transparent border-transparent'
          }`}
        >
          <h4 className="text-md font-medium text-gray-700 mb-2">Admin Notifications</h4>
          {notifLoading ? (
            <p className="text-gray-500">Loading notifications...</p>
          ) : notifError ? (
            <p className="text-red-600">Error loading notifications: {notifError}</p>
          ) : notifications.length === 0 ? (
            <p className="text-gray-500">No notifications available.</p>
          ) : (
            <ul className="space-y-2 max-h-60 overflow-y-auto">
              {notifications.map((n) => (
                <li key={n.id} className="p-2 bg-gray-50 rounded">
                  <strong className="block text-sm font-semibold">{n.title}</strong>
                  <span className="block text-xs text-gray-600">{n.message}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
