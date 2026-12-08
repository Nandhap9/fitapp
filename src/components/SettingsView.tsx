import React from 'react';
import { LogIn, LogOut, Moon, RotateCcw, Sun } from 'lucide-react';
import type { UserProfile } from '../types';

interface SettingsViewProps {
  theme: 'dark' | 'light';
  isDemoMode: boolean;
  userEmail: string | null;
  profile: UserProfile;
  onToggleTheme: () => void;
  onSignInGoogle: () => void;
  onSignOut: () => void;
  onResetDemo: () => void;
  onReopenOnboarding: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  theme,
  isDemoMode,
  userEmail,
  profile,
  onToggleTheme,
  onSignInGoogle,
  onSignOut,
  onResetDemo,
  onReopenOnboarding,
}) => {
  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
          Settings & Account
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Manage appearance, cloud sync authentication, onboarding wizard, and sample data preferences.
        </p>
      </div>

      {/* Appearance */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Display Theme</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Switch between Deep Navy Dark mode and Crisp Light mode.
          </p>
        </div>
        <button
          type="button"
          onClick={onToggleTheme}
          className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-2 whitespace-nowrap"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-sky-500" />}
          {theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        </button>
      </div>

      {/* Account & Persistence */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Account & Cloud Sync</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {isDemoMode
                ? 'Currently exploring with Sample Demo Data. Sign in with Google to persist your profile and logs across devices.'
                : `Signed in as ${userEmail || profile.fullName}. All fitness, meal, water, and weight records sync securely.`}
            </p>
          </div>
          {isDemoMode ? (
            <button
              type="button"
              onClick={onSignInGoogle}
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <LogIn className="w-4 h-4" /> Sign In with Google
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignOut}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <LogOut className="w-4 h-4" /> Sign Out
            </button>
          )}
        </div>
      </div>

      {/* Onboarding & Demo Data */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Onboarding & Sample Data</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Re-run the 3-step onboarding setup or reset the demo workspace to its original sample baseline.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onReopenOnboarding}
            className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap"
          >
            Launch Onboarding Wizard
          </button>
          {isDemoMode && (
            <button
              type="button"
              onClick={onResetDemo}
              className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Demo Data
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
