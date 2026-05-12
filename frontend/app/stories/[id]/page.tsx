import { notFound } from 'next/navigation';
import Image from 'next/image';

interface StoryImage {
  id: string;
  secure_url: string;
  width: number;
  height: number;
  caption?: string | null;
}

const getBaseUrl = () => {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return 'http://localhost:3000';
};

async function getStory(id: string) {
  const res = await fetch(`${getBaseUrl()}/api/stories/${id}`, { cache: 'no-store' });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error('Failed to fetch story');
  return res.json();
}

export const dynamic = 'force-dynamic';

export default async function StoryDetail({ params }: { params: { id: string } }) {
  const story = await getStory(params.id).catch(() => null);
  if (!story) {
    notFound();
    return null;
  }

  return (
    <div className="max-w-3xl mx-auto p-4">
      <h1 className="text-4xl font-bold mb-4 text-gray-900 dark:text-gray-100">{story.title}</h1>
      <div className="text-sm text-gray-500 dark:text-gray-400 mb-4">
        {new Date(story.created_at).toLocaleDateString()}
      </div>
      <div className="prose dark:prose-invert" dangerouslySetInnerHTML={{ __html: story.content }} />
      {story.images && story.images.length > 0 && (
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {(story.images as StoryImage[]).map((img) => (
            <div key={img.id} className="rounded overflow-hidden">
              <Image
                src={img.secure_url}
                alt={img.caption || 'Story image'}
                width={img.width}
                height={img.height}
                className="object-cover w-full h-auto"
              />
              {img.caption && <p className="text-sm text-gray-600 mt-1">{img.caption}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
