// ============================================================
// Layout - Main application layout with header and theme toggle
// ============================================================

import { type ReactNode } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import {
  Cpu,
  LogOut,
  GraduationCap,
  Settings,
} from 'lucide-react';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const { user, logout, isAdmin } = useAuth();

  return (
    <div className="dashboard-bg-light dark:dashboard-bg-dark min-h-screen transition-colors duration-300 relative overflow-hidden">
      {/* Dynamic Background - Enhanced with 6 animated blobs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none -z-10">
        {/* Large blobs */}
        <div className="absolute -top-20 -left-20 w-[500px] h-[500px] bg-cyan-500/30 rounded-full mix-blend-multiply filter blur-3xl opacity-70 animate-float" style={{ animationDelay: '0s', animationDuration: '20s' }}></div>
        <div className="absolute top-1/4 right-0 w-[450px] h-[450px] bg-blue-500/30 rounded-full mix-blend-multiply filter blur-3xl opacity-70 animate-float" style={{ animationDelay: '3s', animationDuration: '18s' }}></div>
        <div className="absolute bottom-0 left-1/4 w-[480px] h-[480px] bg-teal-500/30 rounded-full mix-blend-multiply filter blur-3xl opacity-70 animate-float" style={{ animationDelay: '6s', animationDuration: '22s' }}></div>

        {/* Medium blobs for more depth */}
        <div className="absolute top-1/2 left-1/2 w-[350px] h-[350px] bg-sky-500/20 rounded-full mix-blend-multiply filter blur-3xl opacity-60 animate-float" style={{ animationDelay: '2s', animationDuration: '16s' }}></div>
        <div className="absolute bottom-1/3 right-1/3 w-[320px] h-[320px] bg-emerald-500/20 rounded-full mix-blend-multiply filter blur-3xl opacity-60 animate-float" style={{ animationDelay: '4s', animationDuration: '19s' }}></div>

        {/* Small accent blob */}
        <div className="absolute top-2/3 left-2/3 w-[280px] h-[280px] bg-teal-500/20 rounded-full mix-blend-multiply filter blur-3xl opacity-50 animate-float" style={{ animationDelay: '5s', animationDuration: '15s' }}></div>
      </div>

      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-gray-200/50 dark:border-gray-800/50 bg-white/50 backdrop-blur-2xl border-white/20 shadow-lg dark:bg-gray-900/70 dark:border-gray-800/50 dark:shadow-black/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <div className="flex items-center gap-3 group">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 via-blue-500 to-teal-500 flex items-center justify-center shadow-lg shadow-cyan-500/25 group-hover:shadow-cyan-500/40 transition-all duration-300 group-hover:scale-105">
                <Cpu className="w-6 h-6 text-white animate-pulse" />
              </div>
              <div>
                <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-gray-900 to-gray-600 dark:from-white dark:to-gray-300 tracking-tight">
                  Tech Connection
                </h1>
                <p className="text-[10px] text-gray-500 dark:text-gray-400 -mt-0.5 font-medium uppercase tracking-wider">
                  Secure. Smart. Connected.
                </p>
              </div>
            </div>

            {/* Right side */}
            <div className="flex items-center gap-3">{user && (
              <>
                {/* User info */}
                <div className="hidden sm:flex items-center gap-2 px-4 py-2 rounded-full bg-white/40 backdrop-blur-2xl border border-white/30 shadow-lg dark:bg-gray-900/70 dark:border-gray-800/50 dark:shadow-black/20">
                  {isAdmin ? (
                    <Settings className="w-4 h-4 text-indigo-500" />
                  ) : (
                    <GraduationCap className="w-4 h-4 text-emerald-500" />
                  )}
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    {user.username}
                  </span>
                  <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${isAdmin
                    ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300'
                    : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300'
                    }`}>
                    {user.role}
                  </span>
                </div>

                {/* Logout */}
                <button
                  onClick={logout}
                  className="p-2 rounded-lg text-gray-500 hover:text-red-600 dark:text-gray-400 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-all hover:scale-105"
                  aria-label="Logout"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </>
            )}
            </div>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  );
}
