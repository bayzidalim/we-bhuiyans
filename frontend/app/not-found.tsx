import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#faf9f6] px-6 select-none-touch">
      <div className="max-w-md w-full text-center">
        {/* Soft elegant glass card */}
        <div className="card-soft-border p-8 md:p-12 bg-white/80 backdrop-blur-md shadow-lg border border-gray-100 flex flex-col items-center">
          <div className="w-16 h-16 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center mb-6 animate-fade-scale">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
          </div>
          
          <h1 className="text-3xl font-serif font-semibold text-gray-900 mb-3 tracking-tight">
            Page Not Found
          </h1>
          <p className="text-gray-500 mb-8 text-sm md:text-base font-light leading-relaxed">
            The page you are looking for has either been archived or is not yet part of our family archive.
          </p>

          <Link
            href="/"
            className="w-full inline-flex justify-center items-center px-6 py-3 border border-transparent text-sm font-medium rounded-full text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors shadow-sm cursor-pointer"
          >
            Go Back Home
          </Link>
        </div>
        <p className="mt-8 text-xs text-gray-400 font-light">
          We Bhuiyans Family Archive &copy; {new Date().getFullYear()}
        </p>
      </div>
    </div>
  );
}
