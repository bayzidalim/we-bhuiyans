import Link from 'next/link';
import { notFound } from 'next/navigation';
import { supabaseAdmin } from '@/app/lib/supabaseServer';
import { Photo } from '@/app/types/archive';
import PhotoGrid from '../../components/PhotoGrid';

// Statically regenerated every 5 minutes and served from the CDN. Next 16 only
// applies `revalidate` to a dynamic segment when `generateStaticParams` exists,
// so we enumerate the album ids at build time; ids created later are still
// rendered on demand (`dynamicParams` stays true by default).
export const revalidate = 300;

export async function generateStaticParams() {
  const { data } = await supabaseAdmin
    .from('photo_albums')
    .select('id')
    .limit(200);
  return (data ?? []).map((a: { id: string }) => ({ id: a.id }));
}

interface AlbumData {
  id: string;
  title: string;
  description: string | null;
  created_at: string;
}

export default async function AlbumPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  // Fetch album and photos in parallel
  const [albumRes, photosRes] = await Promise.all([
    supabaseAdmin
      .from('photo_albums')
      .select('id, title, description, created_at')
      .eq('id', id)
      .single(),
    supabaseAdmin
      .from('photos')
      .select('id, public_id, secure_url, width, height, format, caption, tags, created_at')
      .eq('album_id', id)
      .order('created_at', { ascending: false }),
  ]);

  if (albumRes.error || !albumRes.data) {
    notFound();
  }

  const album: AlbumData = albumRes.data;
  const photos: Photo[] = (photosRes.data ?? []).map((p) => ({
    id: p.id,
    public_id: p.public_id,
    secure_url: p.secure_url,
    width: p.width,
    height: p.height,
    format: p.format,
    caption: p.caption,
    tags: p.tags,
    created_at: p.created_at,
    album_id: album.id,
    album_title: album.title,
  }));

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Breadcrumbs / Back button */}
      <div className="mb-6">
        <Link 
          href="/media"
          className="inline-flex items-center text-sm font-medium text-indigo-600 hover:text-indigo-800 transition-colors"
        >
          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          Back to Gallery
        </Link>
      </div>

      {/* Album Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">{album.title}</h1>
        {album.description && (
          <p className="text-gray-600 max-w-3xl mb-4 text-lg">
            {album.description}
          </p>
        )}
        <div className="flex items-center gap-4 text-sm text-gray-500">
          <span>{new Date(album.created_at).toLocaleDateString(undefined, {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
          })}</span>
          <span>•</span>
          <span>{photos.length} photos</span>
        </div>
      </div>

      {/* Photos */}
      <PhotoGrid photos={photos} />
    </main>
  );
}

