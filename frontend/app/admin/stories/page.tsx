'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { apiFetch, createStory, deleteStory, fetchAdminAPI, updateStory, uploadStoryImage } from '@/app/lib/api';
import { useToast } from '@/app/context/ToastContext';
import { StoryImage } from '@/app/types/archive';

interface Story {
  id: string;
  title: string;
  excerpt?: string | null;
  content?: string | null;
  language?: string | null;
  published: boolean;
  created_at: string;
  updated_at?: string | null;
  image_count?: number;
  images?: StoryImage[];
}

interface StoryForm {
  title: string;
  content: string;
  language: string;
  published: boolean;
}

interface CloudinaryUpload {
  public_id: string;
  secure_url: string;
  width: number;
  height: number;
  format: string;
}

const emptyForm: StoryForm = {
  title: '',
  content: '',
  language: 'en', // Default to English
  published: true,
};

const languageLabels: Record<string, string> = {
  en: 'English',
  bn: 'Bangla',
  mixed: 'Mixed',
};

function formatDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export default function AdminStoriesPage() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { success: toastSuccess, error: toastError } = useToast();
  const [stories, setStories] = useState<Story[]>([]);
  const [form, setForm] = useState<StoryForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [storyImages, setStoryImages] = useState<StoryImage[]>([]);
  const [imageCaption, setImageCaption] = useState('');
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadStories();
  }, []);

  useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  const stats = useMemo(() => {
    const published = stories.filter((story) => story.published).length;
    return {
      total: stories.length,
      published,
      drafts: stories.length - published,
    };
  }, [stories]);

  const filteredStories = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return stories.filter((story) => {
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'published' ? story.published : !story.published);
      const matchesQuery =
        !normalizedQuery ||
        `${story.title} ${story.excerpt ?? ''}`.toLowerCase().includes(normalizedQuery);
      return matchesStatus && matchesQuery;
    });
  }, [query, statusFilter, stories]);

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
        const story = await createStory(form);
        setEditingId(story.id);
        setStoryImages([]);
      }
      await loadStories();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save story');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this story permanently?')) return;
    setSaving(true);
    setError(null);
    try {
      await deleteStory(id);
      if (editingId === id) cancelEdit();
      await loadStories();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete story');
    } finally {
      setSaving(false);
    }
  }

  async function handleApprove(story: Story) {
    setSaving(true);
    setError(null);
    try {
      await updateStory(story.id, { title: story.title, published: true });
      toastSuccess(`"${story.title}" has been published!`);
      await loadStories();
    } catch (err) {
      toastError(err instanceof Error ? err.message : 'Failed to approve story');
    } finally {
      setSaving(false);
    }
  }

  async function startEdit(story: Story) {
    setEditingId(story.id);
    setSaving(true);
    setError(null);
    clearImageSelection();
    try {
      const fullStory = await apiFetch(`/stories/${story.id}?include_unpublished=true`);
      setForm({
        title: fullStory.title ?? story.title,
        content: fullStory.content ?? '',
        language: fullStory.language ?? story.language ?? 'en',
        published: Boolean(fullStory.published),
      });
      setStoryImages(Array.isArray(fullStory.images) ? fullStory.images : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load story');
    } finally {
      setSaving(false);
    }
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
    setStoryImages([]);
    setImageCaption('');
    clearImageSelection();
    setError(null);
  }

  function handleImageSelect(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image size must be less than 5MB');
      return;
    }
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setSelectedImage(file);
    setImagePreview(URL.createObjectURL(file));
    setError(null);
  }

  function clearImageSelection() {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setSelectedImage(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  async function uploadSelectedImage() {
    if (!editingId || !selectedImage) return;
    setUploading(true);
    setError(null);

    try {
      const signRes = await fetchAdminAPI('/uploads/sign', { method: 'POST' });
      const { signature, timestamp, api_key, cloud_name, folder } = signRes;

      const formData = new FormData();
      formData.append('file', selectedImage);
      formData.append('api_key', api_key);
      formData.append('timestamp', String(timestamp));
      formData.append('signature', signature);
      formData.append('folder', folder);

      const response = await fetch(`https://api.cloudinary.com/v1_1/${cloud_name}/image/upload`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const body = await response.json();
        throw new Error(body.error?.message || 'Upload to Cloudinary failed');
      }

      const uploaded = (await response.json()) as CloudinaryUpload;
      const image = await uploadStoryImage(editingId, {
        public_id: uploaded.public_id,
        secure_url: uploaded.secure_url,
        width: uploaded.width,
        height: uploaded.height,
        caption: imageCaption.trim() || null,
      });
      setStoryImages((prev) => [...prev, image]);
      setImageCaption('');
      clearImageSelection();
      await loadStories();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload story image');
    } finally {
      setUploading(false);
    }
  }

  async function deleteImage(imageId: string) {
    if (!editingId) return;
    if (!confirm('Remove this image from the story?')) return;
    setUploading(true);
    setError(null);
    try {
      await apiFetch(`/stories/${editingId}/images/${imageId}`, { method: 'DELETE' });
      setStoryImages((prev) => prev.filter((image) => image.id !== imageId));
      await loadStories();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove story image');
    } finally {
      setUploading(false);
    }
  }

  const currentStory = stories.find((story) => story.id === editingId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Stories</h1>
          <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1">
            Create, publish, and illustrate family narratives for the public archive.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:min-w-80">
          {[
            ['Total', stats.total],
            ['Published', stats.published],
            ['Drafts', stats.drafts],
          ].map(([label, value]) => (
            <div key={label} className="rounded-lg border border-gray-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 py-3 shadow-sm">
              <p className="text-xs font-medium text-gray-500 dark:text-zinc-400">{label}</p>
              <p className="mt-1 text-xl font-semibold text-gray-900 dark:text-white">{value}</p>
            </div>
          ))}
        </div>
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-300 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_420px] gap-6">
        <section className="space-y-4">
          <div className="rounded-xl border border-gray-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 shadow-sm">
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3">
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search stories"
                className="w-full rounded-lg border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-3 py-2 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <div className="inline-flex rounded-lg border border-gray-200 dark:border-zinc-800 p-1">
                {(['all', 'published', 'draft'] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setStatusFilter(value)}
                    className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                      statusFilter === value
                        ? 'bg-indigo-600 text-white'
                        : 'text-gray-600 dark:text-zinc-400 hover:bg-gray-50 dark:hover:bg-zinc-800'
                    }`}
                  >
                    {value === 'all' ? 'All' : value === 'published' ? 'Published' : 'Drafts'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-gray-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm overflow-hidden">
            {loading ? (
              <div className="p-8 text-sm text-gray-500 dark:text-zinc-400">Loading stories...</div>
            ) : filteredStories.length === 0 ? (
              <div className="p-8 text-sm text-gray-500 dark:text-zinc-400">No stories match the current filters.</div>
            ) : (
              <div className="divide-y divide-gray-100 dark:divide-zinc-800">
                {filteredStories.map((story) => (
                  <article key={story.id} className="p-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-semibold text-gray-900 dark:text-white">{story.title}</h2>
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                          story.published
                            ? 'bg-green-50 dark:bg-green-950/40 text-green-700 dark:text-green-300'
                            : 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                        }`}>
                          {story.published ? 'Published' : 'Draft'}
                        </span>
                        <span className="text-xs text-gray-400 dark:text-zinc-500">
                          {languageLabels[story.language ?? 'en'] ?? story.language}
                        </span>
                        {story.image_count ? (
                          <span className="text-xs text-gray-400 dark:text-zinc-500">
                            {story.image_count} image{story.image_count === 1 ? '' : 's'}
                          </span>
                        ) : null}
                      </div>
                      {story.excerpt && <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1 line-clamp-2">{story.excerpt}</p>}
                      <p className="text-xs text-gray-400 dark:text-zinc-500 mt-2">{formatDate(story.created_at)}</p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      {!story.published && (
                        <button
                          onClick={() => handleApprove(story)}
                          disabled={saving}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-green-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-50 transition-colors shadow-sm cursor-pointer"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                          Approve
                        </button>
                      )}
                      {story.published && (
                        <Link href={`/stories/${story.id}`} className="text-sm font-medium text-gray-500 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-white">
                          View
                        </Link>
                      )}
                      <button onClick={() => startEdit(story)} className="text-sm font-medium text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300 cursor-pointer">
                        Edit
                      </button>
                      <button onClick={() => handleDelete(story.id)} className="text-sm font-medium text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300 cursor-pointer">
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        <aside className="space-y-4">
          <form onSubmit={handleSubmit} className="rounded-xl border border-gray-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  {editingId ? 'Edit Story' : 'New Story'}
                </h2>
                {currentStory && (
                  <p className="text-xs text-gray-500 dark:text-zinc-400 mt-0.5">
                    Last updated {formatDate(currentStory.updated_at ?? currentStory.created_at)}
                  </p>
                )}
              </div>
              {editingId && (
                <button type="button" onClick={cancelEdit} className="text-sm font-medium text-gray-500 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-white">
                  New
                </button>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1" htmlFor="story-title">Title</label>
              <input
                id="story-title"
                required
                value={form.title}
                onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
                className="w-full rounded-lg border border-gray-300 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-3 py-2 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1" htmlFor="story-content">Content</label>
              <textarea
                id="story-content"
                required
                value={form.content}
                onChange={(event) => setForm((prev) => ({ ...prev, content: event.target.value }))}
                rows={10}
                className="w-full rounded-lg border border-gray-300 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-3 py-2 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <label className="flex items-center gap-3 rounded-lg border border-gray-200 dark:border-zinc-800 px-3 py-2">
              <input
                type="checkbox"
                checked={form.published}
                onChange={(event) => setForm((prev) => ({ ...prev, published: event.target.checked }))}
                className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span className="text-sm font-medium text-gray-700 dark:text-zinc-300">Published</span>
            </label>

            <button
              type="submit"
              disabled={saving}
              className="w-full inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors"
            >
              {saving ? 'Saving...' : editingId ? 'Update Story' : 'Create Story'}
            </button>
          </form>

          <section className="rounded-xl border border-gray-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 shadow-sm space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Images</h2>
              <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1">
                Save the story before attaching images.
              </p>
            </div>

            {editingId ? (
              <>
                <div className="grid grid-cols-2 gap-3">
                  {storyImages.map((image) => (
                    <figure key={image.id} className="group relative overflow-hidden rounded-lg border border-gray-100 dark:border-zinc-800 bg-gray-50 dark:bg-zinc-950">
                      <div className="relative aspect-[4/3]">
                        <Image src={image.secure_url} alt={image.caption || 'Story image'} fill sizes="210px" className="object-cover" />
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteImage(image.id)}
                        className="absolute right-2 top-2 rounded-full bg-black/60 p-1.5 text-white opacity-0 transition-opacity group-hover:opacity-100"
                        aria-label="Remove image"
                      >
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                      {image.caption && <figcaption className="p-2 text-xs text-gray-500 dark:text-zinc-400 line-clamp-2">{image.caption}</figcaption>}
                    </figure>
                  ))}
                </div>

                <div className="rounded-lg border border-dashed border-gray-300 dark:border-zinc-700 p-4 space-y-3">
                  <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageSelect} className="hidden" />
                  {imagePreview ? (
                    <div className="relative aspect-video overflow-hidden rounded-lg bg-gray-900">
                      <Image src={imagePreview} alt="Selected story image" fill unoptimized className="object-contain" />
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full rounded-lg bg-gray-50 dark:bg-zinc-950 px-4 py-8 text-center text-sm font-medium text-gray-600 dark:text-zinc-400 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors"
                    >
                      Select Image
                    </button>
                  )}
                  <input
                    value={imageCaption}
                    onChange={(event) => setImageCaption(event.target.value)}
                    placeholder="Image caption"
                    className="w-full rounded-lg border border-gray-300 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-3 py-2 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={uploadSelectedImage}
                      disabled={!selectedImage || uploading}
                      className="flex-1 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                    >
                      {uploading ? 'Uploading...' : 'Attach Image'}
                    </button>
                    {selectedImage && (
                      <button
                        type="button"
                        onClick={clearImageSelection}
                        className="rounded-lg border border-gray-200 dark:border-zinc-800 px-3 py-2 text-sm font-medium text-gray-600 dark:text-zinc-300 hover:bg-gray-50 dark:hover:bg-zinc-800"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <div className="rounded-lg bg-gray-50 dark:bg-zinc-950 px-4 py-8 text-center text-sm text-gray-500 dark:text-zinc-400">
                Choose an existing story or create one first.
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
