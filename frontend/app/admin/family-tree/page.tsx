'use client';

import { useEffect, useMemo, useState } from 'react';
import { fetchAdminAPI } from '@/app/lib/api';

interface FamilyMember {
  id: string;
  full_name: string;
  gender?: string | null;
  birth_year?: number | null;
  death_year?: number | null;
}

interface Spouse extends FamilyMember {
  marriage_id: string | null;
  marriage_year: number | null;
}

interface Relations {
  parents: FamilyMember[];
  children: FamilyMember[];
  spouses: Spouse[];
}

export default function FamilyTreePage() {
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [relations, setRelations] = useState<Relations>({ parents: [], children: [], spouses: [] });
  const [fatherId, setFatherId] = useState('');
  const [motherId, setMotherId] = useState('');
  const [spouseId, setSpouseId] = useState('');
  const [marriageYear, setMarriageYear] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedMember = useMemo(
    () => members.find((member) => member.id === selectedId) ?? null,
    [members, selectedId]
  );

  const selectableRelatives = useMemo(
    () => members.filter((member) => member.id !== selectedId),
    [members, selectedId]
  );

  async function loadMembers() {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAdminAPI('/members') as FamilyMember[];
      setMembers(data);
      setSelectedId((current) => current || data[0]?.id || '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load family members');
    } finally {
      setLoading(false);
    }
  }

  async function loadRelations(memberId: string) {
    if (!memberId) return;
    setError(null);
    try {
      const data = await fetchAdminAPI(`/members/${memberId}/relations`) as Relations;
      setRelations(data);
      setFatherId(data.parents.find((parent) => parent.gender === 'male')?.id ?? '');
      setMotherId(data.parents.find((parent) => parent.gender === 'female')?.id ?? '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load relationships');
    }
  }

  useEffect(() => {
    loadMembers();
  }, []);

  useEffect(() => {
    loadRelations(selectedId);
  }, [selectedId]);

  async function saveParents() {
    if (!selectedId) return;
    setSaving(true);
    setError(null);
    try {
      await Promise.all([
        fetchAdminAPI(`/members/${selectedId}/parents`, {
          method: 'PATCH',
          body: JSON.stringify({ role: 'father', parent_id: fatherId || null }),
        }),
        fetchAdminAPI(`/members/${selectedId}/parents`, {
          method: 'PATCH',
          body: JSON.stringify({ role: 'mother', parent_id: motherId || null }),
        }),
      ]);
      await loadRelations(selectedId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save parents');
    } finally {
      setSaving(false);
    }
  }

  async function addMarriage() {
    if (!selectedId || !spouseId) return;
    setSaving(true);
    setError(null);
    try {
      const selectedGender = selectedMember?.gender;
      const husband_id = selectedGender === 'female' ? spouseId : selectedId;
      const wife_id = selectedGender === 'female' ? selectedId : spouseId;

      await fetchAdminAPI('/marriages', {
        method: 'POST',
        body: JSON.stringify({
          husband_id,
          wife_id,
          marriage_year: marriageYear ? Number(marriageYear) : null,
        }),
      });
      setSpouseId('');
      setMarriageYear('');
      await loadRelations(selectedId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add marriage');
    } finally {
      setSaving(false);
    }
  }

  async function deleteMarriage(marriageId: string | null) {
    if (!marriageId) return;
    if (!confirm('Remove this spouse relationship?')) return;
    setSaving(true);
    setError(null);
    try {
      await fetchAdminAPI(`/marriages/${marriageId}`, { method: 'DELETE' });
      await loadRelations(selectedId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove marriage');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="bg-white p-8 rounded-lg shadow-sm border border-gray-100">
        <h1 className="text-2xl font-bold text-gray-800 mb-2">Family Tree Editor</h1>
        <p className="text-gray-600">
          Select a family member, review their relationships, and update parents or spouse records.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <section className="rounded-lg border border-gray-100 bg-white p-5 shadow-sm">
          <label className="block text-xs font-black uppercase tracking-widest text-gray-400">
            Family Member
          </label>
          <select
            value={selectedId}
            onChange={(event) => setSelectedId(event.target.value)}
            disabled={loading}
            className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-indigo-500"
          >
            {members.map((member) => (
              <option key={member.id} value={member.id}>
                {member.full_name}{member.birth_year ? ` (${member.birth_year})` : ''}
              </option>
            ))}
          </select>

          {selectedMember && (
            <div className="mt-5 rounded-lg bg-gray-50 p-4">
              <h2 className="font-bold text-gray-900">{selectedMember.full_name}</h2>
              <p className="mt-1 text-sm text-gray-500">
                {[selectedMember.gender, selectedMember.birth_year, selectedMember.death_year ? `d. ${selectedMember.death_year}` : null]
                  .filter(Boolean)
                  .join(' • ') || 'No basic details'}
              </p>
            </div>
          )}
        </section>

        <section className="rounded-lg border border-gray-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-gray-900">Parents</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-gray-700">Father</label>
              <select
                value={fatherId}
                onChange={(event) => setFatherId(event.target.value)}
                className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-indigo-500"
              >
                <option value="">Unknown / none</option>
                {selectableRelatives.map((member) => (
                  <option key={member.id} value={member.id}>{member.full_name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Mother</label>
              <select
                value={motherId}
                onChange={(event) => setMotherId(event.target.value)}
                className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-indigo-500"
              >
                <option value="">Unknown / none</option>
                {selectableRelatives.map((member) => (
                  <option key={member.id} value={member.id}>{member.full_name}</option>
                ))}
              </select>
            </div>
          </div>
          <button
            type="button"
            onClick={saveParents}
            disabled={saving || !selectedId}
            className="mt-4 rounded-md bg-indigo-600 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Parents'}
          </button>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-lg border border-gray-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-gray-900">Spouses</h2>
          <div className="mt-4 space-y-3">
            {relations.spouses.length === 0 ? (
              <p className="text-sm text-gray-500">No spouse relationships recorded.</p>
            ) : relations.spouses.map((spouse) => (
              <div key={spouse.id} className="flex items-center justify-between rounded-lg bg-gray-50 px-4 py-3">
                <div>
                  <p className="font-bold text-gray-900">{spouse.full_name}</p>
                  <p className="text-xs text-gray-500">
                    {spouse.marriage_year ? `Married ${spouse.marriage_year}` : 'Marriage year unknown'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteMarriage(spouse.marriage_id)}
                  disabled={saving}
                  className="rounded-md border border-red-200 px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50 disabled:opacity-50"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-[1fr_140px_auto]">
            <select
              value={spouseId}
              onChange={(event) => setSpouseId(event.target.value)}
              className="rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-indigo-500"
            >
              <option value="">Choose spouse</option>
              {selectableRelatives.map((member) => (
                <option key={member.id} value={member.id}>{member.full_name}</option>
              ))}
            </select>
            <input
              type="number"
              value={marriageYear}
              onChange={(event) => setMarriageYear(event.target.value)}
              placeholder="Year"
              min="1000"
              max={new Date().getFullYear()}
              className="rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-indigo-500"
            />
            <button
              type="button"
              onClick={addMarriage}
              disabled={saving || !spouseId}
              className="rounded-md bg-gray-900 px-4 py-2 text-sm font-bold text-white hover:bg-black disabled:opacity-50"
            >
              Add
            </button>
          </div>
        </section>

        <section className="rounded-lg border border-gray-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-gray-900">Children</h2>
          <div className="mt-4 space-y-3">
            {relations.children.length === 0 ? (
              <p className="text-sm text-gray-500">No children linked to this member.</p>
            ) : relations.children.map((child) => (
              <div key={child.id} className="rounded-lg bg-gray-50 px-4 py-3">
                <p className="font-bold text-gray-900">{child.full_name}</p>
                <p className="text-xs text-gray-500">
                  {[child.gender, child.birth_year].filter(Boolean).join(' • ') || 'No basic details'}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
