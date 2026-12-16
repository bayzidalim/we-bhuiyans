'use client';

import Link from 'next/link';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import UnifiedSearch from './UnifiedSearch';

export default function Header() {
  const { user, profile, loading, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { info } = useToast();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Derive display name — full_name is the canonical field on MemberProfile
  const displayName = profile?.full_name || user?.user_metadata?.full_name || 'Member';
  const avatarUrl = profile?.avatar_url || user?.user_metadata?.avatar_url || null;
  const canViewMemberActivity = Boolean(user && profile);

  // Lock scrolling when mobile menu is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  return (
    <nav className="fixed top-0 w-full bg-white/80 dark:bg-zinc-900/80 backdrop-blur-md z-50 border-b border-gray-100 dark:border-zinc-800 transition-all duration-300">
      <div className="max-w-7xl mx-auto px-6 h-24 flex items-center justify-between">
        
        {/* Brand and Desktop Nav Links */}
        <div className="flex items-center gap-10">
          <Link href="/" className="text-xl font-serif font-bold text-gray-900 dark:text-white tracking-tight">
            We Bhuiyans
          </Link>
          
          {/* Desktop Links */}
          <div className="hidden lg:flex items-center gap-8">
            <Link
              href="/dashboard"
              aria-current={pathname === '/dashboard' ? 'page' : undefined}
              className={`text-sm font-semibold transition-all duration-200 pb-1 border-b-2 ${
                pathname === '/dashboard'
                  ? 'text-indigo-600 dark:text-white border-indigo-600 dark:border-white'
                  : 'text-gray-600 hover:text-indigo-600 dark:text-zinc-400 dark:hover:text-white border-transparent'
              }`}
            >
              Dashboard
            </Link>
            <Link
              href="/family-tree"
              aria-current={pathname === '/family-tree' ? 'page' : undefined}
              className={`text-sm font-semibold transition-all duration-200 pb-1 border-b-2 ${
                pathname === '/family-tree'
                  ? 'text-indigo-600 dark:text-white border-indigo-600 dark:border-white'
                  : 'text-gray-600 hover:text-indigo-600 dark:text-zinc-400 dark:hover:text-white border-transparent'
              }`}
            >
              Family Tree
            </Link>
            <Link
              href="/media"
              aria-current={pathname === '/media' ? 'page' : undefined}
              className={`text-sm font-semibold transition-all duration-200 pb-1 border-b-2 ${
                pathname === '/media'
                  ? 'text-indigo-600 dark:text-white border-indigo-600 dark:border-white'
                  : 'text-gray-600 hover:text-indigo-600 dark:text-zinc-400 dark:hover:text-white border-transparent'
              }`}
            >
              Gallery
            </Link>
            <Link
              href="/stories"
              aria-current={pathname === '/stories' ? 'page' : undefined}
              className={`text-sm font-semibold transition-all duration-200 pb-1 border-b-2 ${
                pathname === '/stories'
                  ? 'text-indigo-600 dark:text-white border-indigo-600 dark:border-white'
                  : 'text-gray-600 hover:text-indigo-600 dark:text-zinc-400 dark:hover:text-white border-transparent'
              }`}
            >
              Stories
            </Link>
            {canViewMemberActivity && (
              <Link 
                href="/activity" 
                aria-current={pathname === '/activity' ? 'page' : undefined}
                className={`text-sm font-semibold transition-all duration-200 pb-1 border-b-2 ${
                  pathname === '/activity'
                    ? 'text-indigo-600 dark:text-white border-indigo-600 dark:border-white'
                    : 'text-gray-600 hover:text-indigo-600 dark:text-zinc-400 dark:hover:text-white border-transparent'
                }`}
              >
                Updates
              </Link>
            )}
          </div>
        </div>
        
        {/* Right Section: Search, Theme Toggle, Auth, Mobile Menu Trigger */}
        <div className="flex items-center gap-4 sm:gap-6">
          
          {/* Desktop Search */}
          <div className="hidden md:block w-64 lg:w-72">
            <UnifiedSearch />
          </div>

          {/* Theme Toggle Button */}
          <button 
            onClick={toggleTheme}
            className="p-2.5 rounded-full hover:bg-gray-100 dark:hover:bg-zinc-800 text-gray-500 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-white transition-colors duration-200 cursor-pointer"
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
          >
            {theme === 'light' ? (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m12.728 0l-.707-.707M6.343 6.343l-.707-.707m2.828 9.9a5 5 0 117.072-7.072 5 5 0 01-7.072 7.072z" />
              </svg>
            )}
          </button>

          {/* Auth Section */}
          {loading ? (
            <div className="w-20 h-10 bg-gray-100/50 dark:bg-zinc-800/50 animate-pulse rounded-full"></div>
          ) : user ? (
            // Logged In Desktop State
            <div className="relative hidden lg:block">
              <button 
                onClick={() => setMenuOpen(!menuOpen)}
                aria-expanded={menuOpen}
                aria-haspopup="true"
                className="flex items-center gap-2 px-3 py-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                {avatarUrl ? (
                  <img src={avatarUrl} alt={displayName} className="w-8 h-8 rounded-full border border-gray-200 dark:border-zinc-700 object-cover" />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold text-xs">
                    {displayName.charAt(0).toUpperCase()}
                  </div>
                )}
                <span className="text-sm font-medium text-gray-700 dark:text-zinc-300 hidden sm:block truncate max-w-[100px]">{displayName}</span>
              </button>
              
              {/* Dropdown Menu */}
              {menuOpen && (
                <div 
                  role="menu"
                  className="absolute right-0 mt-2 w-80 bg-white dark:bg-zinc-900 rounded-xl shadow-xl py-2 border border-gray-100 dark:border-zinc-800 ring-1 ring-black ring-opacity-5 animate-scale-in origin-top-right overflow-hidden"
                >
                  {/* Identity Block */}
                  <div className="px-5 py-4 border-b border-gray-100 dark:border-zinc-800 bg-gray-50/50 dark:bg-zinc-950/50">
                    <p className="text-base font-bold text-gray-900 dark:text-white truncate tracking-tight">{displayName}</p>
                    <p className="text-sm text-gray-500 dark:text-zinc-400 truncate mb-1">{user.email}</p>
                    <span className="inline-block px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-zinc-400 border border-gray-200 dark:border-zinc-700">
                      {(profile?.role === 'admin' || profile?.is_admin) ? 'Family archivist' : 'Family member'}
                    </span>
                  </div>
                  
                  <div className="py-2">
                    <Link 
                      role="menuitem"
                      href={profile?.id ? `/profile/${profile.id}` : '#'} 
                      className={`block px-5 py-3 transition-colors group ${!profile?.id ? 'opacity-50 pointer-events-none' : 'hover:bg-gray-50 dark:hover:bg-zinc-850'}`}
                      onClick={() => setMenuOpen(false)}
                    >
                      <div className="text-sm font-medium text-gray-900 dark:text-white group-hover:text-indigo-600">My Profile</div>
                      <div className="text-xs text-gray-500 dark:text-zinc-400 mt-0.5">Your personal information and activity</div>
                    </Link>

                    <Link 
                      role="menuitem"
                      href={profile?.id ? `/profile/${profile.id}#contributions` : '#'} 
                      className={`block px-5 py-3 transition-colors group ${!profile?.id ? 'opacity-50 pointer-events-none' : 'hover:bg-gray-50 dark:hover:bg-zinc-850'}`}
                      onClick={() => setMenuOpen(false)}
                    >
                      <div className="text-sm font-medium text-gray-900 dark:text-white group-hover:text-indigo-600">My Contributions</div>
                      <div className="text-xs text-gray-500 dark:text-zinc-400 mt-0.5">Stories and memories you’ve shared</div>
                    </Link>

                    {/* Admin Section */}
                    {(profile?.role === 'admin' || profile?.is_admin) && (
                      <>
                        <div className="my-2 border-t border-gray-100 dark:border-zinc-800 mx-5"></div>
                        <div className="bg-gray-50/30 dark:bg-zinc-950/20 py-1">
                          <div className="px-5 py-1 text-xs font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wider">
                            Admin
                          </div>
                          <Link 
                            role="menuitem"
                            href="/admin" 
                            className="block px-5 py-3 hover:bg-white dark:hover:bg-zinc-800 transition-all group"
                            onClick={() => setMenuOpen(false)}
                          >
                            <div className="text-sm font-medium text-gray-900 dark:text-white group-hover:text-indigo-600">Manage Family Archive</div>
                            <div className="text-xs text-gray-500 dark:text-zinc-400 mt-0.5">Members, stories, media, and moderation</div>
                          </Link>
                          <Link 
                            role="menuitem"
                            href="/admin#notifications" 
                            className="block px-5 py-3 hover:bg-white dark:hover:bg-zinc-800 transition-all group"
                            onClick={() => setMenuOpen(false)}
                          >
                            <div className="text-sm font-medium text-gray-900 dark:text-white group-hover:text-indigo-600">Notifications</div>
                            <div className="text-xs text-gray-500 dark:text-zinc-400 mt-0.5">Pending reviews and updates</div>
                          </Link>
                        </div>
                      </>
                    )}

                    <div className="my-1 border-t border-gray-100 dark:border-zinc-800 mx-5"></div>
                    
                    <button
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        signOut();
                        info('Signed out successfully.');
                      }}
                      className="block w-full text-left px-5 py-3 text-sm text-gray-600 dark:text-zinc-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-gray-50 dark:hover:bg-zinc-850 transition-colors cursor-pointer"
                    >
                      Sign out
                    </button>
                  </div>
                </div>
              )}

              {/* Close menu when clicking outside (simple overlay) */}
              {menuOpen && (
                <div className="fixed inset-0 z-[-1]" onClick={() => setMenuOpen(false)}></div>
              )}
            </div>
          ) : (
            // Logged Out State
            <Link
              href="/auth"
              className="hidden lg:inline-block px-6 py-2.5 text-sm font-medium text-gray-900 dark:text-white bg-gray-50 dark:bg-zinc-800 hover:bg-gray-100 dark:hover:bg-zinc-700 rounded-full transition-all duration-200"
            >
              Sign In
            </Link>
          )}

          {/* Mobile Hamburger Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle Mobile Menu"
            className="p-2.5 rounded-full lg:hidden hover:bg-gray-100 dark:hover:bg-zinc-800 text-gray-600 dark:text-zinc-400 cursor-pointer"
          >
            {mobileMenuOpen ? (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16m-7 6h7" />
              </svg>
            )}
          </button>

        </div>
      </div>

      {/* Slide-in Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 top-24 z-40 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-md lg:hidden flex flex-col justify-between border-t border-gray-100 dark:border-zinc-800 transition-all duration-300">
          <div className="p-6 space-y-6 overflow-y-auto flex-1">
            
            {/* Mobile Integrated Search */}
            <div>
              <p className="text-xs font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wider mb-2">Search</p>
              <UnifiedSearch />
            </div>

            {/* Navigation Links */}
            <div className="space-y-4">
              <p className="text-xs font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wider mb-1">Explore</p>
              <Link
                href="/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                aria-current={pathname === '/dashboard' ? 'page' : undefined}
                className={`block text-lg font-bold transition-colors ${
                  pathname === '/dashboard'
                    ? 'text-indigo-600 dark:text-indigo-400'
                    : 'text-gray-800 hover:text-indigo-600 dark:text-zinc-200 dark:hover:text-white'
                }`}
              >
                Dashboard
              </Link>
              <Link
                href="/family-tree"
                onClick={() => setMobileMenuOpen(false)}
                aria-current={pathname === '/family-tree' ? 'page' : undefined}
                className={`block text-lg font-bold transition-colors ${
                  pathname === '/family-tree'
                    ? 'text-indigo-600 dark:text-indigo-400'
                    : 'text-gray-800 hover:text-indigo-600 dark:text-zinc-200 dark:hover:text-white'
                }`}
              >
                Family Tree
              </Link>
              <Link 
                href="/media" 
                onClick={() => setMobileMenuOpen(false)}
                aria-current={pathname === '/media' ? 'page' : undefined}
                className={`block text-lg font-bold transition-colors ${
                  pathname === '/media'
                    ? 'text-indigo-600 dark:text-indigo-400'
                    : 'text-gray-800 hover:text-indigo-600 dark:text-zinc-200 dark:hover:text-white'
                }`}
              >
                Gallery
              </Link>
              <Link 
                href="/stories" 
                onClick={() => setMobileMenuOpen(false)}
                aria-current={pathname === '/stories' ? 'page' : undefined}
                className={`block text-lg font-bold transition-colors ${
                  pathname === '/stories'
                    ? 'text-indigo-600 dark:text-indigo-400'
                    : 'text-gray-800 hover:text-indigo-600 dark:text-zinc-200 dark:hover:text-white'
                }`}
              >
                Stories
              </Link>
              {canViewMemberActivity && (
                <Link 
                  href="/activity" 
                  onClick={() => setMobileMenuOpen(false)}
                  aria-current={pathname === '/activity' ? 'page' : undefined}
                  className={`block text-lg font-bold transition-colors ${
                    pathname === '/activity'
                      ? 'text-indigo-600 dark:text-indigo-400'
                      : 'text-gray-800 hover:text-indigo-600 dark:text-zinc-200 dark:hover:text-white'
                  }`}
                >
                  Updates
                </Link>
              )}
            </div>

            {/* User Identity block for mobile */}
            {user ? (
              <div className="border-t border-gray-100 dark:border-zinc-800 pt-6 space-y-4">
                <p className="text-xs font-semibold text-gray-500 dark:text-zinc-400 uppercase tracking-wider mb-1">Your Account</p>
                <div className="flex items-center gap-3">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt={displayName} className="w-10 h-10 rounded-full border border-gray-200 dark:border-zinc-700 object-cover" />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold text-sm">
                      {displayName.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <h4 className="text-base font-bold text-gray-900 dark:text-white leading-tight">{displayName}</h4>
                    <p className="text-xs text-gray-500 dark:text-zinc-400">{user.email}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2">
                  <Link 
                    href={profile?.id ? `/profile/${profile.id}` : '#'} 
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex justify-center items-center py-3 bg-gray-50 dark:bg-zinc-900 border border-gray-200/50 dark:border-zinc-800 rounded-xl text-xs font-bold text-gray-700 dark:text-zinc-300 hover:bg-indigo-50 hover:text-indigo-600"
                  >
                    My Profile
                  </Link>
                  <Link 
                    href={profile?.id ? `/profile/${profile.id}#contributions` : '#'} 
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex justify-center items-center py-3 bg-gray-50 dark:bg-zinc-900 border border-gray-200/50 dark:border-zinc-800 rounded-xl text-xs font-bold text-gray-700 dark:text-zinc-300 hover:bg-indigo-50 hover:text-indigo-600"
                  >
                    Contributions
                  </Link>
                </div>

                {(profile?.role === 'admin' || profile?.is_admin) && (
                  <div className="bg-zinc-50 dark:bg-zinc-900/50 p-4 rounded-2xl border border-zinc-100 dark:border-zinc-800/80 space-y-3">
                    <p className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-widest">Archivist Actions</p>
                    <Link 
                      href="/admin" 
                      onClick={() => setMobileMenuOpen(false)}
                      className="block text-sm font-bold text-gray-800 hover:text-indigo-600 dark:text-zinc-300 dark:hover:text-white"
                    >
                      Manage Family Archive
                    </Link>
                    <Link 
                      href="/admin#notifications" 
                      onClick={() => setMobileMenuOpen(false)}
                      className="block text-sm font-bold text-gray-800 hover:text-indigo-600 dark:text-zinc-300 dark:hover:text-white"
                    >
                      Notifications Queue
                    </Link>
                  </div>
                )}
              </div>
            ) : null}

          </div>

          {/* Footer Actions inside drawer */}
          <div className="p-6 border-t border-gray-100 dark:border-zinc-800 bg-gray-50/50 dark:bg-zinc-950/20 flex gap-4">
            {user ? (
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  signOut();
                  info('Signed out successfully.');
                }}
                className="w-full py-4 text-center text-sm font-bold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/20 hover:bg-red-100 rounded-2xl transition-colors cursor-pointer"
              >
                Sign Out
              </button>
            ) : (
              <Link
                href="/auth"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full py-4 text-center text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-2xl transition-colors"
              >
                Sign In
              </Link>
            )}
          </div>

        </div>
      )}
    </nav>
  );
}
