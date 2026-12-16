'use client';

/**
 * Admin Member Profile Editor
 *
 * Edit the rich profile fields of a family member:
 *   biography, photo URL, place of birth/death, occupation, privacy
 */

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { apiFetch, fetchAdminAPI } from '@/app/lib/api';

interface Member {
    id: string;
    name: string;
    gender: string;
    birth_year: number | null;
    death_year: number | null;
    status: string;
    biography: string | null;
    photo_public_id: string | null;
    photo_secure_url: string | null;
    place_of_birth: string | null;
    place_of_death: string | null;
    occupation: string | null;
    latitude: number | null;
    longitude: number | null;
    privacy: string;
}

export default function AdminMemberProfilePage() {
    const { id } = useParams();
    const router = useRouter();
    const [member, setMember] = useState<Member | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);

    useEffect(() => {
        if (!id) return;
        loadMember();
    }, [id]);

    async function loadMember() {
        try {
            const data = await apiFetch(`/people/${id}`);
            setMember(data);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to load member');
        } finally {
            setLoading(false);
        }
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!member) return;
        setSaving(true);
        setError(null);
        setSuccess(false);

        try {
            await fetchAdminAPI(`/members/${member.id}/profile`, {
                method: 'PUT',
                body: JSON.stringify({
                    biography: member.biography || null,
                    photo_public_id: member.photo_public_id || null,
                    photo_secure_url: member.photo_secure_url || null,
                    place_of_birth: member.place_of_birth || null,
                    place_of_death: member.place_of_death || null,
                    occupation: member.occupation || null,
                    latitude: member.latitude,
                    longitude: member.longitude,
                    privacy: member.privacy,
                }),
            });
            setSuccess(true);
            setTimeout(() => setSuccess(false), 3000);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Unknown error');
        } finally {
            setSaving(false);
        }
    }

    if (loading) {
        return <div className="p-8 text-center text-gray-500">Loading member...</div>;
    }

    if (!member) {
        return <div className="p-8 text-center text-red-600">Member not found</div>;
    }

    return (
        <div className="p-6 md:p-8 max-w-3xl mx-auto">
            <div className="mb-6 flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-serif text-gray-900">Edit Profile: {member.name}</h1>
                    <p className="text-sm text-gray-500 mt-1">
                        {member.birth_year && `${member.birth_year}`}
                        {member.birth_year && member.death_year && ' – '}
                        {member.death_year && `${member.death_year}`}
                    </p>
                </div>
                <button
                    onClick={() => router.back()}
                    className="text-sm text-gray-600 hover:text-gray-900"
                >← Back</button>
            </div>

            {error && (
                <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>
            )}
            {success && (
                <div className="mb-4 p-3 bg-green-50 text-green-700 rounded-lg text-sm">
                    Profile updated successfully!
                </div>
            )}

            <form onSubmit={handleSubmit} className="card-soft-border bg-white p-6 space-y-4">
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Biography (Markdown)</label>
                    <textarea
                        value={member.biography ?? ''}
                        onChange={(e) => setMember({ ...member, biography: e.target.value })}
                        rows={6}
                        placeholder="Tell the story of this family member..."
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    />
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Occupation</label>
                        <input
                            type="text"
                            value={member.occupation ?? ''}
                            onChange={(e) => setMember({ ...member, occupation: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Privacy</label>
                        <select
                            value={member.privacy}
                            onChange={(e) => setMember({ ...member, privacy: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                        >
                            <option value="public">Public</option>
                            <option value="family">Family only</option>
                            <option value="admin">Admin only</option>
                        </select>
                    </div>
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Place of birth</label>
                    <input
                        type="text"
                        value={member.place_of_birth ?? ''}
                        onChange={(e) => setMember({ ...member, place_of_birth: e.target.value })}
                        placeholder="e.g. Dhaka, Bangladesh"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    />
                </div>

                {member.status === 'deceased' && (
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Place of death</label>
                        <input
                            type="text"
                            value={member.place_of_death ?? ''}
                            onChange={(e) => setMember({ ...member, place_of_death: e.target.value })}
                            placeholder="e.g. London, UK"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                        />
                    </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Latitude (optional)</label>
                        <input
                            type="number"
                            step="any"
                            value={member.latitude ?? ''}
                            onChange={(e) => setMember({ ...member, latitude: e.target.value ? parseFloat(e.target.value) : null })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Longitude (optional)</label>
                        <input
                            type="number"
                            step="any"
                            value={member.longitude ?? ''}
                            onChange={(e) => setMember({ ...member, longitude: e.target.value ? parseFloat(e.target.value) : null })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                        />
                    </div>
                </div>

                <div className="border-t pt-4">
                    <h3 className="text-sm font-medium text-gray-700 mb-2">Photo (Cloudinary)</h3>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs text-gray-500 mb-1">Public ID</label>
                            <input
                                type="text"
                                value={member.photo_public_id ?? ''}
                                onChange={(e) => setMember({ ...member, photo_public_id: e.target.value })}
                                placeholder="family/member-name"
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs text-gray-500 mb-1">Secure URL</label>
                            <input
                                type="url"
                                value={member.photo_secure_url ?? ''}
                                onChange={(e) => setMember({ ...member, photo_secure_url: e.target.value })}
                                placeholder="https://res.cloudinary.com/..."
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                            />
                        </div>
                    </div>
                    {member.photo_secure_url && (
                        <div className="mt-3">
                            <img
                                src={member.photo_secure_url}
                                alt={member.name}
                                className="w-32 h-32 object-cover rounded-lg"
                            />
                        </div>
                    )}
                </div>

                <div className="flex justify-end pt-4 border-t">
                    <button
                        type="submit"
                        disabled={saving}
                        className="px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 disabled:opacity-50"
                    >
                        {saving ? 'Saving...' : 'Save Profile'}
                    </button>
                </div>
            </form>
        </div>
    );
}