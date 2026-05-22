'use client';

import { useEffect, useState } from 'react';
import { fetchAdminAPI } from '@/app/lib/api';

interface HealthResponse {
  ok: boolean;
  message: string;
  checkedAt: string;
  admin: {
    email: string;
    role: string;
    is_admin: boolean;
    status: string;
  };
  counts: {
    familyMembers: number;
    platformMembers: number;
    albums: number;
    stories: number;
  };
  configuration: Record<string, boolean>;
}

export default function SettingsPage() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadHealth() {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAdminAPI('/health') as HealthResponse;
      setHealth(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load admin health');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadHealth();
  }, []);

  return (
    <div className="space-y-6">
      <div className="bg-white p-8 rounded-lg shadow-sm border border-gray-100">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 mb-2">Admin Settings</h1>
            <p className="text-gray-600">
              Check admin access, live database connectivity, and deployment configuration.
            </p>
          </div>
          <button
            type="button"
            onClick={loadHealth}
            disabled={loading}
            className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-bold text-white hover:bg-black disabled:opacity-50"
          >
            {loading ? 'Checking...' : 'Refresh'}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      {loading && !health ? (
        <div className="rounded-lg border border-gray-100 bg-white p-8 text-gray-500 shadow-sm">
          Loading system status...
        </div>
      ) : health ? (
        <>
          <div className="grid gap-4 md:grid-cols-4">
            {Object.entries(health.counts).map(([label, value]) => (
              <div key={label} className="rounded-lg border border-gray-100 bg-white p-5 shadow-sm">
                <p className="text-xs font-black uppercase tracking-widest text-gray-400">
                  {label.replace(/([A-Z])/g, ' $1')}
                </p>
                <p className="mt-2 text-3xl font-black text-gray-900">{value}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-lg border border-gray-100 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-gray-900">Current Admin</h2>
              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="font-medium text-gray-500">Email</dt>
                  <dd className="text-right font-bold text-gray-900">{health.admin.email}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="font-medium text-gray-500">Role</dt>
                  <dd className="font-bold text-gray-900">{health.admin.role}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="font-medium text-gray-500">Admin Flag</dt>
                  <dd className={health.admin.is_admin ? 'font-bold text-green-700' : 'font-bold text-amber-700'}>
                    {health.admin.is_admin ? 'Enabled' : 'Role based'}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="font-medium text-gray-500">Status</dt>
                  <dd className="font-bold text-gray-900">{health.admin.status}</dd>
                </div>
              </dl>
            </section>

            <section className="rounded-lg border border-gray-100 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-gray-900">Configuration</h2>
              <div className="mt-4 grid gap-3">
                {Object.entries(health.configuration).map(([key, enabled]) => (
                  <div key={key} className="flex items-center justify-between rounded-lg bg-gray-50 px-4 py-3">
                    <span className="text-sm font-medium text-gray-700">{key}</span>
                    <span className={`rounded-full px-3 py-1 text-xs font-black uppercase tracking-widest ${
                      enabled ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                    }`}>
                      {enabled ? 'Set' : 'Missing'}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <div className="rounded-lg border border-green-100 bg-green-50 p-4 text-sm font-medium text-green-800">
            {health.message}. Last checked {new Date(health.checkedAt).toLocaleString()}.
          </div>
        </>
      ) : null}
    </div>
  );
}
