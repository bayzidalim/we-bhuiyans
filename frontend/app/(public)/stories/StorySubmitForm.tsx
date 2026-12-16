'use client';

import { useState, useRef, useEffect } from 'react';
import { useAuth } from '@/app/context/AuthContext';
import { useToast } from '@/app/context/ToastContext';
import { createStory } from '@/app/lib/api';

/**
 * StorySubmitForm
 * 
 * Inline form on the public /stories page.
 * Visible only to logged-in users. Expands when "Share a Story" is clicked.
 * Non-admin submissions default to unpublished (pending admin review).
 */
export default function StorySubmitForm() {
  const { user, profile, loading: authLoading } = useAuth();
  const { success: toastSuccess, error: toastError } = useToast();

  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [language, setLanguage] = useState('en');
  const [submitting, setSubmitting] = useState(false);

  const titleRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLDivElement>(null);

  const isAdmin = profile?.role === 'admin' || profile?.is_admin === true;

  // Focus title input when form opens
  useEffect(() => {
    if (isOpen && titleRef.current) {
      // Small delay to wait for animation
      setTimeout(() => titleRef.current?.focus(), 150);
    }
  }, [isOpen]);

  // Don't render anything if loading or not logged in
  if (authLoading || !user) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      toastError('Please enter a title for your story.');
      return;
    }

    if (!content.trim()) {
      toastError('Please write some content for your story.');
      return;
    }

    setSubmitting(true);
    try {
      await createStory({
        title: title.trim(),
        content: content.trim(),
        language: language || null,
      });

      if (isAdmin) {
        toastSuccess('Story published successfully!');
      } else {
        toastSuccess('Story submitted! It will appear once an admin reviews it.', 6000);
      }

      // Reset form
      setTitle('');
      setContent('');
      setLanguage('en');
      setIsOpen(false);
    } catch (err: unknown) {
      toastError(err instanceof Error ? err.message : 'Failed to submit story. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = () => {
    setIsOpen(false);
    // Don't clear the form in case user wants to resume
  };

  return (
    <div ref={formRef} className="w-full">
      {!isOpen ? (
        /* ── Collapsed: Trigger Button ── */
        <button
          onClick={() => setIsOpen(true)}
          className="group w-full flex items-center justify-center gap-3 px-6 py-4 bg-white dark:bg-zinc-900 border-2 border-dashed border-gray-200 dark:border-zinc-800 hover:border-indigo-300 dark:hover:border-indigo-800 rounded-2xl transition-all duration-300 hover:shadow-md cursor-pointer"
        >
          <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
            <svg className="w-5 h-5 text-indigo-500 dark:text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
          </div>
          <div className="text-left">
            <p className="text-sm font-semibold text-gray-800 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
              Share a Story
            </p>
            <p className="text-xs text-gray-400 dark:text-zinc-500">
              {isAdmin ? 'Write and publish a family story' : 'Submit a story for the family archive'}
            </p>
          </div>
        </button>
      ) : (
        /* ── Expanded: Submission Form ── */
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-2xl shadow-lg dark:shadow-black/30 overflow-hidden animate-fade-scale"
        >
          {/* Form Header */}
          <div className="px-6 py-4 border-b border-gray-100 dark:border-zinc-800 bg-gray-50/50 dark:bg-zinc-950/30 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-indigo-100 dark:bg-indigo-950/50 flex items-center justify-center">
                <svg className="w-4 h-4 text-indigo-600 dark:text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-800 dark:text-white">Share a Story</h3>
                {!isAdmin && (
                  <p className="text-[11px] text-gray-400 dark:text-zinc-500">Your story will be reviewed before publishing</p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={handleCancel}
              className="p-1.5 rounded-lg text-gray-400 dark:text-zinc-500 hover:text-gray-600 dark:hover:text-zinc-300 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              aria-label="Close form"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Form Body */}
          <div className="p-6 space-y-5">
            {/* Title */}
            <div>
              <label htmlFor="story-title" className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1.5">
                Title <span className="text-red-400">*</span>
              </label>
              <input
                ref={titleRef}
                id="story-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Give your story a meaningful title"
                required
                maxLength={200}
                className="w-full rounded-xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-4 py-2.5 text-sm text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-zinc-600 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-950 transition-colors"
              />
            </div>

            {/* Content */}
            <div>
              <label htmlFor="story-content" className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1.5">
                Story <span className="text-red-400">*</span>
              </label>
              <textarea
                id="story-content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write your family story, memory, or historical account..."
                required
                rows={8}
                className="w-full rounded-xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-4 py-3 text-sm text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-zinc-600 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-950 transition-colors resize-y min-h-[120px]"
              />
              <p className="text-xs text-gray-400 dark:text-zinc-500 mt-1.5">
                Tip: Separate paragraphs with blank lines for better readability.
              </p>
            </div>

            {/* Language */}
            <div>
              <label htmlFor="story-language" className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1.5">
                Language
              </label>
              <select
                id="story-language"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full sm:w-48 rounded-xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-4 py-2.5 text-sm text-gray-700 dark:text-zinc-200 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-950 transition-colors"
              >
                <option value="en">English</option>
                <option value="bn">বাংলা (Bangla)</option>
                <option value="mixed">Mixed</option>
              </select>
            </div>
          </div>

          {/* Form Footer */}
          <div className="px-6 py-4 border-t border-gray-100 dark:border-zinc-800 bg-gray-50/30 dark:bg-zinc-950/20 flex items-center justify-between gap-4">
            {!isAdmin && (
              <div className="flex items-center gap-2 text-xs text-amber-600 dark:text-amber-400">
                <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>Submitted stories are reviewed by an admin before publishing</span>
              </div>
            )}
            <div className="flex items-center gap-3 ml-auto">
              <button
                type="button"
                onClick={handleCancel}
                disabled={submitting}
                className="px-4 py-2 text-sm font-medium text-gray-600 dark:text-zinc-400 hover:text-gray-800 dark:hover:text-zinc-200 transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || !title.trim() || !content.trim()}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 dark:disabled:bg-indigo-800 rounded-xl shadow-sm transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                {submitting ? (
                  <>
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Submitting...
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                    </svg>
                    {isAdmin ? 'Publish Story' : 'Submit Story'}
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
