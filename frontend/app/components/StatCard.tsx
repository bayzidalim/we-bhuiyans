import Link from 'next/link';

const COLOR_CLASSES: Record<string, string> = {
  amber: 'bg-amber-50 text-amber-700 border-amber-200',
  blue: 'bg-blue-50 text-blue-700 border-blue-200',
  green: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  orange: 'bg-orange-50 text-orange-700 border-orange-200',
  indigo: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  rose: 'bg-rose-50 text-rose-700 border-rose-200',
  purple: 'bg-purple-50 text-purple-700 border-purple-200',
};

interface StatCardProps {
  label: string;
  value: number;
  sublabel?: string;
  color?: string;
  href: string;
}

export default function StatCard({
  label,
  value,
  sublabel,
  color = 'amber',
  href,
}: StatCardProps) {
  return (
    <Link
      href={href}
      className={`card-soft-border p-4 text-center bg-white hover:shadow-md transition-shadow ${COLOR_CLASSES[color] ?? ''}`}
    >
      <div className="text-2xl md:text-3xl font-serif">{value}</div>
      <div className="text-xs uppercase tracking-widest mt-1 opacity-80">{label}</div>
      {sublabel && <div className="text-xs mt-1 opacity-60">{sublabel}</div>}
    </Link>
  );
}
