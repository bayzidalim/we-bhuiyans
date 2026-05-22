import Header from '@/app/components/Header';

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#09090b] flex flex-col justify-between selection:bg-indigo-100 selection:text-indigo-900 dark:selection:bg-indigo-900 dark:selection:text-indigo-100 transition-colors duration-300">
      <Header />
      <div className="flex-grow pt-24">
        {children}
      </div>
    </div>
  );
}

