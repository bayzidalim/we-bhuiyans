'use client';

import React, { createContext, useContext, useState, useCallback, useRef } from 'react';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface Toast {
  id: string;
  message: string;
  type: ToastType;
  duration?: number;
}

interface ToastContextType {
  toast: (message: string, type?: ToastType, duration?: number) => void;
  success: (message: string, duration?: number) => void;
  error: (message: string, duration?: number) => void;
  info: (message: string, duration?: number) => void;
  warning: (message: string, duration?: number) => void;
  toasts: Toast[];
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  // Map of toast id → the animated dismiss callback registered by each ToastCard
  const dismissCallbacksRef = useRef<Map<string, () => void>>(new Map());

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    dismissCallbacksRef.current.delete(id);
  }, []);

  const registerDismiss = useCallback((id: string, fn: () => void) => {
    dismissCallbacksRef.current.set(id, fn);
  }, []);

  const addToast = useCallback((message: string, type: ToastType = 'info', duration = 4000) => {
    const id = Math.random().toString(36).substring(2, 9);
    const newToast: Toast = { id, message, type, duration };

    setToasts((prev) => [...prev, newToast]);

    if (duration > 0) {
      setTimeout(() => {
        // Route through the card's own animated dismiss if registered; else hard-remove
        const animatedDismiss = dismissCallbacksRef.current.get(id);
        if (animatedDismiss) {
          animatedDismiss();
        } else {
          dismiss(id);
        }
      }, duration);
    }
  }, [dismiss]);

  const success = useCallback((message: string, duration?: number) => addToast(message, 'success', duration), [addToast]);
  const error = useCallback((message: string, duration?: number) => addToast(message, 'error', duration), [addToast]);
  const info = useCallback((message: string, duration?: number) => addToast(message, 'info', duration), [addToast]);
  const warning = useCallback((message: string, duration?: number) => addToast(message, 'warning', duration), [addToast]);

  return (
    <ToastContext.Provider value={{ toast: addToast, success, error, info, warning, toasts, dismiss }}>
      {children}
      <ToastContainer toasts={toasts} dismiss={dismiss} registerDismiss={registerDismiss} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}

function ToastContainer({
  toasts,
  dismiss,
  registerDismiss,
}: {
  toasts: Toast[];
  dismiss: (id: string) => void;
  registerDismiss: (id: string, fn: () => void) => void;
}) {
  return (
    <div
      className="fixed bottom-6 right-6 z-50 flex flex-col gap-3 max-w-md w-full pointer-events-none"
      aria-live="assertive"
    >
      {toasts.map((t) => (
        <ToastCard
          key={t.id}
          toast={t}
          onDismiss={() => dismiss(t.id)}
          registerDismiss={registerDismiss}
        />
      ))}
    </div>
  );
}


function ToastCard({
  toast,
  onDismiss,
  registerDismiss,
}: {
  toast: Toast;
  onDismiss: () => void;
  registerDismiss: (id: string, fn: () => void) => void;
}) {
  const [isDismissing, setIsDismissing] = useState(false);
  const dismissedRef = useRef(false); // guard against double-removal race

  const handleDismiss = useCallback(() => {
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    setIsDismissing(true);
    setTimeout(onDismiss, 300); // wait for fade-out transition
  }, [onDismiss]);

  // Register this card's animated dismiss so the auto-timer can call it
  React.useEffect(() => {
    registerDismiss(toast.id, handleDismiss);
  }, [toast.id, handleDismiss, registerDismiss]);

  // Color schemes for different status types
  const themeStyles = {
    success: {
      border: 'border-emerald-500/30 dark:border-emerald-500/20',
      iconBg: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-500',
      progress: 'bg-emerald-500',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      )
    },
    error: {
      border: 'border-rose-500/30 dark:border-rose-500/20',
      iconBg: 'bg-rose-50 dark:bg-rose-950/50 text-rose-500',
      progress: 'bg-rose-500',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      )
    },
    warning: {
      border: 'border-amber-500/30 dark:border-amber-500/20',
      iconBg: 'bg-amber-50 dark:bg-amber-950/50 text-amber-500',
      progress: 'bg-amber-500',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
      )
    },
    info: {
      border: 'border-indigo-500/30 dark:border-indigo-500/20',
      iconBg: 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-500',
      progress: 'bg-indigo-500',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      )
    }
  };

  const style = themeStyles[toast.type];

  return (
    <div
      role="alert"
      className={`pointer-events-auto flex items-center justify-between w-full max-w-sm bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md border ${style.border} rounded-xl shadow-lg shadow-gray-250/10 dark:shadow-black/40 overflow-hidden relative transition-all duration-300 ${
        isDismissing
          ? 'opacity-0 scale-95 translate-y-2'
          : 'animate-slide-up-fade'
      }`}
    >
      <div className="flex items-center gap-3.5 px-4 py-4 flex-1">
        <div className={`p-2 rounded-lg shrink-0 ${style.iconBg}`}>
          {style.icon}
        </div>
        <p className="text-sm font-medium text-gray-800 dark:text-zinc-200 tracking-tight leading-snug">
          {toast.message}
        </p>
      </div>

      <button
        onClick={handleDismiss}
        className="p-1 mr-3 rounded-full text-gray-400 dark:text-zinc-500 hover:text-gray-600 dark:hover:text-zinc-300 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer shrink-0"
        aria-label="Close notification"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>

      {/* Subtle Countdown Progress Bar */}
      {toast.duration && toast.duration > 0 && (
        <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-gray-100 dark:bg-zinc-800">
          <div 
            className={`h-full ${style.progress}`}
            style={{
              animation: `shrink-progress ${toast.duration}ms linear forwards`
            }}
          />
        </div>
      )}
    </div>
  );
}
