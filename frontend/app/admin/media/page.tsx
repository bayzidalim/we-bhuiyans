'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { fetchAdminAPI } from '../../lib/api';

interface Album {
  id: string;
  title: string;
  description?: string;
  cover_url?: string;
  cover_photo_id?: string | null;
  photo_count?: number | { count: number }[];
  created_at: string;
}

interface Photo {
  id: string;
  public_id: string;
  secure_url: string;
  width: number;
  height: number;
  format: string;
  caption?: string;
  tags?: string[] | null;
  album_id?: string | null;
  album_title?: string;
  created_at: string;
}

interface PhotosResponse {
  photos: Photo[];
  total: number;
}

export default function MediaPage() {
  const [albums, setAlbums] = useState<Album[]>([]);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'photos' | 'albums'>('photos');
  const [editingPhoto, setEditingPhoto] = useState<Photo | null>(null);
  const [editingAlbum, setEditingAlbum] = useState<Album | null>(null);
  const [photoForm, setPhotoForm] = useState({ caption: '', tags: '', album_id: '' });
  const [albumForm, setAlbumForm] = useState({ title: '', description: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [albumsRes, photosRes] = await Promise.all([
        fetchAdminAPI('/albums'),
        fetchAdminAPI('/photos?limit=20'),
      ]);
      setAlbums(Array.isArray(albumsRes) ? albumsRes : []);
      setPhotos((photosRes as PhotosResponse).photos || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load media');
    } finally {
      setLoading(false);
    }
  };

  const photoCountFor = (album: Album) => {
    if (typeof album.photo_count === 'number') return album.photo_count;
    if (Array.isArray(album.photo_count)) return album.photo_count[0]?.count ?? 0;
    return 0;
  };

  const startEditPhoto = (photo: Photo) => {
    setEditingPhoto(photo);
    setPhotoForm({
      caption: photo.caption ?? '',
      tags: (photo.tags ?? []).join(', '),
      album_id: photo.album_id ?? '',
    });
  };

  const savePhoto = async () => {
    if (!editingPhoto) return;
    setSaving(true);
    setError(null);
    try {
      await fetchAdminAPI(`/photos/${editingPhoto.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          caption: photoForm.caption.trim() || null,
          album_id: photoForm.album_id || null,
          tags: photoForm.tags
            .split(',')
            .map((tag) => tag.trim())
            .filter(Boolean),
        }),
      });
      setEditingPhoto(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save photo');
    } finally {
      setSaving(false);
    }
  };

  const deletePhoto = async (photo: Photo) => {
    if (!confirm('Delete this photo record? This does not remove the Cloudinary asset.')) return;
    setSaving(true);
    setError(null);
    try {
      await fetchAdminAPI(`/photos/${photo.id}`, { method: 'DELETE' });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete photo');
    } finally {
      setSaving(false);
    }
  };

  const startEditAlbum = (album: Album) => {
    setEditingAlbum(album);
    setAlbumForm({
      title: album.title,
      description: album.description ?? '',
    });
  };

  const saveAlbum = async () => {
    if (!editingAlbum) return;
    setSaving(true);
    setError(null);
    try {
      await fetchAdminAPI(`/albums/${editingAlbum.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: albumForm.title.trim(),
          description: albumForm.description.trim() || null,
          cover_photo_id: editingAlbum.cover_photo_id ?? null,
        }),
      });
      setEditingAlbum(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save album');
    } finally {
      setSaving(false);
    }
  };

  const deleteAlbum = async (album: Album) => {
    if (!confirm('Delete this album? Photos in the album may prevent deletion until they are moved.')) return;
    setSaving(true);
    setError(null);
    try {
      await fetchAdminAPI(`/albums/${album.id}`, { method: 'DELETE' });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete album');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Media Library</h1>
          <p className="text-sm text-gray-500 mt-1">
            {photos.length} photos • {albums.length} albums
          </p>
        </div>
        <Link
          href="/admin/media/upload"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 transition-colors shadow-sm"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Upload Photo
        </Link>
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex gap-4">
          <button
            onClick={() => setActiveTab('photos')}
            className={`pb-3 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === 'photos'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Photos
          </button>
          <button
            onClick={() => setActiveTab('albums')}
            className={`pb-3 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === 'albums'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Albums
          </button>
        </nav>
      </div>

      {/* Photos Grid */}
      {activeTab === 'photos' && (
        <div>
          {photos.length === 0 ? (
            <div className="text-center py-12 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
              <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <h3 className="mt-4 text-lg font-medium text-gray-900">No photos yet</h3>
              <p className="mt-1 text-sm text-gray-500">Start by uploading your first photo.</p>
              <Link
                href="/admin/media/upload"
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Upload Photo
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {photos.map((photo) => (
                <div
                  key={photo.id}
                  className="group relative aspect-square bg-gray-100 rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-shadow"
                >
                  <Image
                    src={photo.secure_url}
                    alt={photo.caption || 'Photo'}
                    fill
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 20vw"
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="absolute top-2 right-2 flex gap-2">
                      <button
                        type="button"
                        onClick={() => startEditPhoto(photo)}
                        className="rounded bg-white/90 px-2 py-1 text-xs font-bold text-gray-900 hover:bg-white"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deletePhoto(photo)}
                        disabled={saving}
                        className="rounded bg-red-600/90 px-2 py-1 text-xs font-bold text-white hover:bg-red-600 disabled:opacity-50"
                      >
                        Delete
                      </button>
                    </div>
                    <div className="absolute bottom-0 left-0 right-0 p-3">
                      {photo.caption && (
                        <p className="text-white text-sm font-medium truncate">{photo.caption}</p>
                      )}
                      <p className="text-white/70 text-xs mt-0.5">
                        {photo.width}×{photo.height} • {photo.format.toUpperCase()}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Albums Grid */}
      {activeTab === 'albums' && (
        <div>
          {albums.length === 0 ? (
            <div className="text-center py-12 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
              <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
              <h3 className="mt-4 text-lg font-medium text-gray-900">No albums yet</h3>
              <p className="mt-1 text-sm text-gray-500">Albums help organize your photos.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {albums.map((album) => (
                <div
                  key={album.id}
                  className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm hover:shadow-md transition-shadow"
                >
                  <div className="aspect-video bg-gray-100 relative">
                    {album.cover_url ? (
                      <Image
                        src={album.cover_url}
                        alt={album.title}
                        fill
                        sizes="(max-width: 1024px) 50vw, 33vw"
                        className="object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <svg className="w-16 h-16 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      </div>
                    )}
                    <div className="absolute bottom-2 right-2 bg-black/60 text-white text-xs px-2 py-1 rounded-full">
                      {photoCountFor(album)} photos
                    </div>
                  </div>
                  <div className="p-4">
                    <h3 className="font-semibold text-gray-900">{album.title}</h3>
                    {album.description && (
                      <p className="text-sm text-gray-500 mt-1 line-clamp-2">{album.description}</p>
                    )}
                    <div className="mt-4 flex gap-2">
                      <button
                        type="button"
                        onClick={() => startEditAlbum(album)}
                        className="rounded-md border border-gray-200 px-3 py-1.5 text-xs font-bold text-gray-700 hover:bg-gray-50"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteAlbum(album)}
                        disabled={saving}
                        className="rounded-md border border-red-200 px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50 disabled:opacity-50"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {editingPhoto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-gray-900">Edit Photo</h2>
            <div className="mt-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Caption</label>
                <input
                  value={photoForm.caption}
                  onChange={(event) => setPhotoForm({ ...photoForm, caption: event.target.value })}
                  className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Album</label>
                <select
                  value={photoForm.album_id}
                  onChange={(event) => setPhotoForm({ ...photoForm, album_id: event.target.value })}
                  className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-indigo-500"
                >
                  <option value="">No album</option>
                  {albums.map((album) => (
                    <option key={album.id} value={album.id}>{album.title}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Tags</label>
                <input
                  value={photoForm.tags}
                  onChange={(event) => setPhotoForm({ ...photoForm, tags: event.target.value })}
                  placeholder="family, wedding, archive"
                  className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-indigo-500"
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditingPhoto(null)}
                className="rounded-md border border-gray-200 px-4 py-2 text-sm font-bold text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={savePhoto}
                disabled={saving}
                className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Photo'}
              </button>
            </div>
          </div>
        </div>
      )}

      {editingAlbum && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-gray-900">Edit Album</h2>
            <div className="mt-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Title</label>
                <input
                  value={albumForm.title}
                  onChange={(event) => setAlbumForm({ ...albumForm, title: event.target.value })}
                  className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Description</label>
                <textarea
                  value={albumForm.description}
                  onChange={(event) => setAlbumForm({ ...albumForm, description: event.target.value })}
                  rows={4}
                  className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-indigo-500"
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditingAlbum(null)}
                className="rounded-md border border-gray-200 px-4 py-2 text-sm font-bold text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveAlbum}
                disabled={saving || !albumForm.title.trim()}
                className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Album'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
