import Link from 'next/link';
import { supabaseAdmin } from '@/app/lib/supabaseServer';
import { Album, Photo } from '@/app/types/archive';
import CloudinaryImage from './components/CloudinaryImage';
import PhotoGrid from './components/PhotoGrid';

// Statically regenerated every 5 minutes and served from the CDN.
export const revalidate = 300;

interface AlbumCoverPhoto {
  secure_url: string | null;
  width: number | null;
  height: number | null;
}

interface AlbumWithCover {
  id: string;
  title: string;
  description: string | null;
  created_at: string;
  cover_photo_id: string | null;
  photos?: AlbumCoverPhoto | AlbumCoverPhoto[] | null;
}

interface PhotoWithAlbum {
  id: string;
  public_id: string;
  secure_url: string;
  width: number;
  height: number;
  format: string;
  caption: string | null;
  tags: string[] | null;
  created_at: string;
  photo_albums?: PhotoAlbumEmbed | PhotoAlbumEmbed[] | null;
}

interface PhotoAlbumEmbed {
  id: string;
  title: string;
}

function getPhotoAlbum(album: PhotoWithAlbum['photo_albums']): PhotoAlbumEmbed | null {
  return Array.isArray(album) ? album[0] ?? null : album ?? null;
}

export default async function MediaGalleryPage() {
  // Single round trip: albums, the newest photos, and the album_id of every
  // photo are fetched in parallel. Per-album photo counts are then derived in
  // JS instead of firing one COUNT query per album (which used to make this
  // page take N+2 sequential Supabase round trips).
  const [albumsRes, photosRes, albumIdRowsRes] = await Promise.all([
    supabaseAdmin
      .from('photo_albums')
      .select(`
        id,
        title,
        description,
        created_at,
        cover_photo_id,
        photos!cover_photo_id ( secure_url, width, height )
      `)
      .order('created_at', { ascending: false }),
    supabaseAdmin
      .from('photos')
      .select(`
        id, public_id, secure_url, width, height, format, caption, tags, created_at,
        photo_albums!photos_album_id_fkey ( id, title )
      `)
      .order('created_at', { ascending: false })
      .range(0, 11),
    supabaseAdmin
      .from('photos')
      .select('album_id')
      .not('album_id', 'is', null),
  ]);

  if (albumsRes.error) {
    console.error('[media/page] Failed to fetch albums from Supabase:', albumsRes.error);
  }
  if (photosRes.error) {
    console.error('[media/page] Failed to fetch photos from Supabase:', photosRes.error);
  }

  const photoCounts = new Map<string, number>();
  for (const row of (albumIdRowsRes.data ?? []) as Array<{ album_id: string | null }>) {
    if (!row.album_id) continue;
    photoCounts.set(row.album_id, (photoCounts.get(row.album_id) ?? 0) + 1);
  }

  const albums: Album[] = ((albumsRes.data ?? []) as AlbumWithCover[]).map((album) => {
    const embeddedCover = album.photos;
    const coverPhoto = Array.isArray(embeddedCover)
      ? embeddedCover[0] ?? null
      : embeddedCover ?? null;

    return {
      id: album.id,
      title: album.title,
      description: album.description,
      created_at: album.created_at,
      cover_url: coverPhoto?.secure_url ?? null,
      cover_width: coverPhoto?.width ?? null,
      cover_height: coverPhoto?.height ?? null,
      photo_count: photoCounts.get(album.id) ?? 0,
    };
  });

  const dataPhotos = photosRes.data;

  const photos: Photo[] = ((dataPhotos ?? []) as PhotoWithAlbum[]).map((p) => {
    const album = getPhotoAlbum(p.photo_albums);
    return {
      id: p.id,
      public_id: p.public_id,
      secure_url: p.secure_url,
      width: p.width,
      height: p.height,
      format: p.format,
      caption: p.caption,
      tags: p.tags,
      created_at: p.created_at,
      album_id: album?.id ?? null,
      album_title: album?.title ?? null,
    };
  });

  const hasNoData = albums.length === 0 && photos.length === 0;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12 transition-colors duration-300">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white font-serif">Family Gallery</h1>
        <p className="mt-2 text-gray-600 dark:text-zinc-400">Preserving our memories for generations</p>
      </div>

      {hasNoData ? (
        <div className="max-w-lg mx-auto text-center py-16 px-8 bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-850 rounded-3xl shadow-xl space-y-6 animate-fade-scale">
          <div className="w-24 h-24 bg-indigo-50 dark:bg-indigo-950/40 rounded-full flex items-center justify-center mx-auto text-indigo-600 dark:text-indigo-400">
            <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-serif font-semibold text-gray-900 dark:text-white">Gallery is Empty</h2>
            <p className="text-sm text-gray-500 dark:text-zinc-400 leading-relaxed">
              No historical photos or albums have been uploaded yet. Help us build our shared digital archive by contributing your visual records!
            </p>
          </div>
          <div className="pt-2">
            <Link 
              href="/admin/media/upload"
              className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl shadow-md transition-all cursor-pointer"
            >
              <span>Contribute Photos</span>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            </Link>
          </div>
        </div>
      ) : (
        <>
          {/* Albums Section */}
          {albums.length > 0 && (
            <section>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
                <svg className="w-5 h-5 text-indigo-600 dark:text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
                Photo Albums
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                {albums.map((album) => (
                  <Link 
                    key={album.id} 
                    href={`/media/albums/${album.id}`}
                    className="group block bg-white dark:bg-zinc-900 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow border border-gray-100/50 dark:border-zinc-800"
                  >
                    <div className="aspect-video relative bg-gray-100 dark:bg-zinc-950 overflow-hidden">
                      {album.cover_url ? (
                        <CloudinaryImage
                          src={album.cover_url}
                          alt={album.title}
                          fill
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-300 dark:text-zinc-700">
                          <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                        </div>
                      )}
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
                      <div className="absolute bottom-2 right-2 bg-black/60 text-white text-xs px-2 py-1 rounded-full">
                        {album.photo_count} photos
                      </div>
                    </div>
                    <div className="p-4">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                        {album.title}
                      </h3>
                      {album.description && (
                        <p className="mt-1 text-sm text-gray-500 dark:text-zinc-400 line-clamp-2">{album.description}</p>
                      )}
                      <p className="mt-3 text-xs text-gray-400 dark:text-zinc-500">
                        {new Date(album.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Recent Photos Section */}
          <section>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                <svg className="w-5 h-5 text-indigo-600 dark:text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                Recent Uploads
              </h2>
            </div>
            <PhotoGrid photos={photos} />
          </section>
        </>
      )}
    </main>
  );
}
