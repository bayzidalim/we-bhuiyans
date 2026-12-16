import Link from 'next/link';

interface QuickLinkProps {
  href: string;
  icon: string;
  label: string;
}

export default function QuickLink({ href, icon, label }: QuickLinkProps) {
  return (
    <Link
      href={href}
      className="card-soft-border p-4 bg-white text-center hover:bg-amber-50 transition-colors group"
    >
      <div className="text-2xl mb-1">{icon}</div>
      <div className="text-xs text-gray-700 group-hover:text-amber-900 font-medium">
        {label}
      </div>
    </Link>
  );
}
