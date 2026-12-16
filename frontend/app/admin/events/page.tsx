'use client';

/**
 * Admin Events Management Page
 *
 * CRUD interface for timeline events. Admin can create, edit, delete events.
 */

import { useState, useEffect } from 'react';
import { fetchAdminAPI } from '@/app/lib/api';

interface Event {
    id: string;
    member_id: string | null;
    title: string;
    description: string | null;
    event_date: string;
    date_precision: string;
    event_type: string;
    location: string | null;
    privacy: string;
}

const EVENT_TYPES = [
    'birth', 'death', 'marriage', 'migration', 'education', 'career', 'achievement', 'custom',
];
const DATE_PRECISIONS = ['exact', 'month', 'year', 'decade', 'approximate'];
const PRIVACY_LEVELS = ['public', 'family', 'admin'];

export default function AdminEventsPage() {
    const [events, setEvents] = useState<Event[]>([]);
    const [loading, setLoading] = useState(true);
    const [editing, setEditing] = useState<Event | null>(null);
    const [showForm, setShowForm] = useState(false);

    useEffect(() => {
        loadEvents();
    }, []);

    async function loadEvents() {
        try {
            const data = await fetchAdminAPI('/events');
            setEvents(data.events ?? []);
        } catch (err) {
            console.error('Failed to load events', err);
        } finally {
            setLoading(false);
        }
    }

    async function handleDelete(id: string) {
        if (!confirm('Delete this event permanently?')) return;
        try {
            await fetchAdminAPI(`/events/${id}`, { method: 'DELETE' });
            setEvents(events.filter((e) => e.id !== id));
        } catch (err) {
            console.error('Failed to delete event', err);
            alert(err instanceof Error ? err.message : 'Failed to delete event');
        }
    }

    function startNew() {
        setEditing(null);
        setShowForm(true);
    }

    function startEdit(event: Event) {
        setEditing(event);
        setShowForm(true);
    }

    if (loading) {
        return <div className="p-8 text-center text-gray-500">Loading events...</div>;
    }

    return (
        <div className="p-6 md:p-8 max-w-6xl mx-auto">
            <div className="flex items-center justify-between mb-6">
                <h1 className="text-2xl font-serif text-gray-900">Manage Events</h1>
                <button
                    onClick={startNew}
                    className="px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 transition"
                >
                    + New Event
                </button>
            </div>

            {showForm && (
                <EventForm
                    key={editing?.id ?? 'new'}
                    event={editing}
                    onClose={() => setShowForm(false)}
                    onSaved={() => {
                        setShowForm(false);
                        loadEvents();
                    }}
                />
            )}

            <div className="card-soft-border bg-white overflow-hidden">
                <table className="w-full">
                    <thead className="bg-gray-50 border-b">
                        <tr>
                            <th className="px-4 py-3 text-left text-xs font-bold text-gray-500 uppercase">Date</th>
                            <th className="px-4 py-3 text-left text-xs font-bold text-gray-500 uppercase">Title</th>
                            <th className="px-4 py-3 text-left text-xs font-bold text-gray-500 uppercase">Type</th>
                            <th className="px-4 py-3 text-left text-xs font-bold text-gray-500 uppercase">Privacy</th>
                            <th className="px-4 py-3 text-right text-xs font-bold text-gray-500 uppercase">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y">
                        {events.length === 0 ? (
                            <tr>
                                <td colSpan={5} className="px-4 py-12 text-center text-gray-500">
                                    No events yet. Click "New Event" to create one.
                                </td>
                            </tr>
                        ) : (
                            events.map((e) => (
                                <tr key={e.id} className="hover:bg-gray-50">
                                    <td className="px-4 py-3 text-sm text-gray-600">{e.event_date}</td>
                                    <td className="px-4 py-3 text-sm font-medium text-gray-900">{e.title}</td>
                                    <td className="px-4 py-3 text-sm text-gray-600 capitalize">{e.event_type}</td>
                                    <td className="px-4 py-3 text-sm">
                                        <span className={`px-2 py-1 rounded-full text-xs ${
                                            e.privacy === 'public' ? 'bg-green-100 text-green-700' :
                                            e.privacy === 'family' ? 'bg-amber-100 text-amber-700' :
                                            'bg-red-100 text-red-700'
                                        }`}>{e.privacy}</span>
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        <button
                                            onClick={() => startEdit(e)}
                                            className="text-amber-700 hover:text-amber-900 text-sm font-medium mr-3"
                                        >Edit</button>
                                        <button
                                            onClick={() => handleDelete(e.id)}
                                            className="text-red-600 hover:text-red-800 text-sm font-medium"
                                        >Delete</button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

function EventForm({ event, onClose, onSaved }: {
    event: Event | null;
    onClose: () => void;
    onSaved: () => void;
}) {
    const [formData, setFormData] = useState({
        title: event?.title ?? '',
        description: event?.description ?? '',
        event_date: event?.event_date ?? new Date().toISOString().split('T')[0],
        date_precision: event?.date_precision ?? 'exact',
        event_type: event?.event_type ?? 'custom',
        location: event?.location ?? '',
        privacy: event?.privacy ?? 'public',
    });
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setSaving(true);
        setError(null);

        try {
            const url = event ? `/events/${event.id}` : '/events';
            const method = event ? 'PUT' : 'POST';
            await fetchAdminAPI(url, {
                method,
                body: JSON.stringify({
                    ...formData,
                    description: formData.description || undefined,
                    location: formData.location || undefined,
                }),
            });
            onSaved();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Unknown error');
        } finally {
            setSaving(false);
        }
    }

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <h2 className="text-xl font-serif text-gray-900">
                        {event ? 'Edit Event' : 'New Event'}
                    </h2>

                    {error && (
                        <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">
                            {error}
                        </div>
                    )}

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
                        <input
                            type="text"
                            required
                            value={formData.title}
                            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Event date</label>
                            <input
                                type="date"
                                required
                                value={formData.event_date}
                                onChange={(e) => setFormData({ ...formData, event_date: e.target.value })}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Date precision</label>
                            <select
                                value={formData.date_precision}
                                onChange={(e) => setFormData({ ...formData, date_precision: e.target.value })}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                            >
                                {DATE_PRECISIONS.map((p) => (
                                    <option key={p} value={p}>{p}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Event type</label>
                            <select
                                value={formData.event_type}
                                onChange={(e) => setFormData({ ...formData, event_type: e.target.value })}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                            >
                                {EVENT_TYPES.map((t) => (
                                    <option key={t} value={t}>{t}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Privacy</label>
                            <select
                                value={formData.privacy}
                                onChange={(e) => setFormData({ ...formData, privacy: e.target.value })}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                            >
                                {PRIVACY_LEVELS.map((p) => (
                                    <option key={p} value={p}>{p}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Location (optional)</label>
                        <input
                            type="text"
                            value={formData.location}
                            onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Description (optional)</label>
                        <textarea
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            rows={3}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                        />
                    </div>

                    <div className="flex justify-end gap-2 pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg"
                        >Cancel</button>
                        <button
                            type="submit"
                            disabled={saving}
                            className="px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 disabled:opacity-50"
                        >
                            {saving ? 'Saving...' : 'Save'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}