'use client';

import { FormEvent, useEffect, useState } from 'react';
import { apiFetch, createStory, deleteStory, updateStory } from '@/app/lib/api';

interface Story {
  id: string;
  title: string;
  excerpt?: string | null;
  language?: string | null;
  published: boolean;
  created_at: string;
  updated_at?: string | null;
}

interface StoryForm {
  title: string;
  content: string;
  language: string;
  published: boolean;
}

const emptyForm: StoryForm = {
  title: '',
  content: '',
  language: 'en',
  published: true,
};

export default function AdminStoriesPage() {
  const [stories, setStories] = useState<Story[]>([]);
  const [form, setForm] = useState<StoryForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadStories();
  }, []);

  async function loadStories() {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch('/stories?include_unpublished=true');
      setStories(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load stories');
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);

    try {
      if (editingId) {
        await updateStory(editingId, form);
      } else {
        await createStory(form);
      }
      setForm(emptyForm);
      setEditingId(null);
      await loadStories();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save story');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this story permanently?')) return;
    setError(null);
    try {
      await deleteStory(id);
      await loadStories();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete story');
    }
  }

  async function startEdit(story: Story) {
    setEditingId(story.id);
    setSaving(true);
    setError(null);
    try {
      const fullStory = await apiFetch(`/stories/${story.id}?include_unpublished=true`);
      setForm({
        title: fullStory.title ?? story.title,
        content: fullStory.content ?? '',
        language: fullStory.language ?? story.language ?? 'en',
        published: Boolean(fullStory.published),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load story');
    } finally {
      setSaving(false);
    }
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
    setError(null);
  }

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-lg border border-gray-100 shadow-sm">
        <h1 className="text-2xl font-bold text-gray-900">Stories</h1>
        <p className="text-sm text-gray-500 mt-1">Create and curate family narratives for the public archive.</p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg border border-gray-100 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold text-gray-900">{editingId ? 'Edit Story' : 'New Story'}</h2>
          {editingId && (
            <button type="button" onClick={cancelEdit} className="text-sm font-medium text-gray-500 hover:text-gray-900">
              Cancel
            </button>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="story-title">Title</label>
          <input
            id="story-title"
            required
            value={form.title}
            onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="story-content">Content</label>
          <textarea
            id="story-content"
            required
            value={form.content}
            onChange={(event) => setForm((prev) => ({ ...prev, content: event.target.value }))}
            rows={8}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="story-language">Language</label>
            <select
              id="story-language"
              value={form.language}
              onChange={(event) => setForm((prev) => ({ ...prev, language: event.target.value }))}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="en">English</option>
              <option value="bn">Bangla</option>
              <option value="mixed">Mixed</option>
            </select>
          </div>

          <label className="flex items-center gap-3 rounded-lg border border-gray-200 px-3 py-2">
            <input
              type="checkbox"
              checked={form.published}
              onChange={(event) => setForm((prev) => ({ ...prev, published: event.target.checked }))}
              className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span className="text-sm font-medium text-gray-700">Published</span>
          </label>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {saving ? 'Saving...' : editingId ? 'Update Story' : 'Create Story'}
        </button>
      </form>

      <div className="bg-white rounded-lg border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-6 text-gray-500">Loading stories...</div>
        ) : stories.length === 0 ? (
          <div className="p-6 text-gray-500">No stories yet.</div>
        ) : (
          <div className="divide-y divide-gray-100">
            {stories.map((story) => (
              <div key={story.id} className="p-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-gray-900">{story.title}</h3>
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${story.published ? 'bg-green-50 text-green-700' : 'bg-amber-50 text-amber-700'}`}>
                      {story.published ? 'Published' : 'Draft'}
                    </span>
                  </div>
                  {story.excerpt && <p className="text-sm text-gray-500 mt-1 line-clamp-2">{story.excerpt}</p>}
                  <p className="text-xs text-gray-400 mt-2">{new Date(story.created_at).toLocaleDateString()}</p>
                </div>
                <div className="flex gap-3">
                  <button onClick={() => startEdit(story)} className="text-sm font-medium text-indigo-600 hover:text-indigo-800">
                    Edit
                  </button>
                  <button onClick={() => handleDelete(story.id)} className="text-sm font-medium text-red-600 hover:text-red-800">
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
