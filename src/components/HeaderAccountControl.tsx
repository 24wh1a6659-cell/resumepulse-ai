import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ChevronDown,
  Loader2,
  LogOut,
  RefreshCw,
  UserCheck,
  X,
} from 'lucide-react';
import type { AuthUser } from '../types/auth';

function GoogleMark({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3.01h3.88c2.27-2.09 3.54-5.17 3.54-8.88Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.94-2.85l-3.88-3.01c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.96H1.27v3.11A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.33A7.2 7.2 0 0 1 4.9 12c0-.81.14-1.6.38-2.33V6.56H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.44l4.01-3.11Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.71c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.56l4.01 3.11C6.23 6.82 8.88 4.71 12 4.71Z"
      />
    </svg>
  );
}

function getInitials(name: string): string {
  const parts = (name || 'U').trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return (parts[0] || 'U').slice(0, 2).toUpperCase();
}

function UserAvatar({
  user,
  size = 'sm',
}: {
  user: AuthUser;
  size?: 'sm' | 'md';
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const sizeClass = size === 'sm' ? 'h-7 w-7 text-[11px]' : 'h-9 w-9 text-xs';

  useEffect(() => {
    setImgFailed(false);
  }, [user.photoURL]);

  if (user.photoURL && !imgFailed) {
    return (
      <img
        src={user.photoURL}
        alt={user.displayName}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${sizeClass} rounded-full object-cover border border-zinc-200 dark:border-zinc-700 shrink-0 select-none`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`inline-flex ${sizeClass} items-center justify-center rounded-full bg-indigo-600 font-semibold text-white shrink-0 select-none`}
    >
      {getInitials(user.displayName)}
    </span>
  );
}

interface HeaderAccountControlProps {
  user: AuthUser | null;
  authReady: boolean;
  isSigningIn: boolean;
  onGoogleSignIn: () => void;
  onSignOut: () => void;
  compact?: boolean;
}

export function HeaderAccountControl({
  user,
  authReady,
  isSigningIn,
  onGoogleSignIn,
  onSignOut,
  compact = false,
}: HeaderAccountControlProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isMenuOpen]);

  if (!authReady && !user) {
    return (
      <div
        className="h-8 w-36 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-900 animate-pulse"
        aria-hidden="true"
      />
    );
  }

  if (user) {
    return (
      <div className="relative z-30" ref={menuRef}>
        <button
          type="button"
          onClick={() => setIsMenuOpen((prev) => !prev)}
          aria-expanded={isMenuOpen}
          aria-haspopup="menu"
          className="inline-flex items-center gap-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-left hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors duration-150 shadow-xs cursor-pointer"
        >
          <UserAvatar user={user} size="sm" />
          {!compact && (
            <div className="min-w-0 max-w-[170px] hidden sm:block leading-tight">
              <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-50 truncate">
                {user.displayName}
              </div>
              <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                {user.email}
              </div>
            </div>
          )}
          <ChevronDown className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
        </button>

        {isMenuOpen && (
          <div
            role="menu"
            className="absolute right-0 mt-2 w-64 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xl z-40 overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 flex items-center gap-3">
              <UserAvatar user={user} size="md" />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-50 truncate">
                  {user.displayName}
                </div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                  {user.email}
                </div>
                {user.isDemoFallback && (
                  <div className="mt-0.5 text-[11px] font-medium text-amber-600 dark:text-amber-400">
                    Preview Demo Session
                  </div>
                )}
              </div>
            </div>

            <div className="p-1.5 space-y-1">
              <button
                type="button"
                role="menuitem"
                disabled={isSigningIn}
                onClick={() => {
                  setIsMenuOpen(false);
                  onGoogleSignIn();
                }}
                className="w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors duration-150 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
                Switch Google account
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setIsMenuOpen(false);
                  onSignOut();
                }}
                className="w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors duration-150 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5 shrink-0" />
                Sign out
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <button
      type="button"
      disabled={isSigningIn}
      onClick={onGoogleSignIn}
      className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-800 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors duration-150 shadow-xs whitespace-nowrap shrink-0 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
    >
      {isSigningIn ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-500 shrink-0" />
      ) : (
        <GoogleMark className="h-3.5 w-3.5 shrink-0" />
      )}
      <span>
        {isSigningIn ? 'Opening Google…' : compact ? 'Sign in' : 'Continue with Google'}
      </span>
    </button>
  );
}

export interface AuthFallbackState {
  message: string;
  allowDemoFallback: boolean;
}

interface AuthFallbackBannerProps {
  banner: AuthFallbackState;
  isSigningIn: boolean;
  onRetryPopup: () => void;
  onUseDemoAccount: () => void;
  onDismiss: () => void;
}

export function AuthFallbackBanner({
  banner,
  isSigningIn,
  onRetryPopup,
  onUseDemoAccount,
  onDismiss,
}: AuthFallbackBannerProps) {
  return (
    <div
      role="status"
      className="mb-6 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs"
    >
      <div className="flex items-start gap-3 min-w-0">
        <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
        <div className="space-y-1 min-w-0">
          <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
            Google OAuth popup unavailable in this preview frame
          </div>
          <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
            {banner.message}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <button
          type="button"
          disabled={isSigningIn}
          onClick={onRetryPopup}
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-800 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors duration-150 whitespace-nowrap shrink-0 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5 text-indigo-500" />
          Retry Popup
        </button>

        {banner.allowDemoFallback && (
          <button
            type="button"
            onClick={onUseDemoAccount}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3 py-1.5 text-xs font-medium text-white transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <UserCheck className="h-3.5 w-3.5" />
            Use Demo Account
          </button>
        )}

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss authentication notice"
          className="rounded-lg p-1.5 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-black/5 dark:hover:bg-white/10 transition-colors duration-150 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
