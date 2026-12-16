import ActivityClient from './ActivityClient';

// No server-side data here — the feed is loaded client-side by <ActivityClient />,
// so this page can be prerendered and served straight from the CDN.
export default function ActivityPage() {
  return (
    <div className="min-h-screen bg-[#faf9f6]">
      <ActivityClient />
    </div>
  );
}

