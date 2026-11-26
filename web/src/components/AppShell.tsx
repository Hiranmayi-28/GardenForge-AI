import React, { useEffect, useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  Box,
  Home,
  Images,
  LayoutDashboard,
  Menu,
  PenTool,
  Sparkles,
  Trees,
  X,
} from 'lucide-react';
import { api } from '../api/client';
import { useStudioStore } from '../store/studioStore';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/editor-3d', label: '3D Garden Editor', icon: Box },
  { to: '/sketch-studio', label: 'Sketch Studio', icon: PenTool },
  { to: '/ai-renderer', label: 'AI Renderer', icon: Sparkles },
  { to: '/gallery', label: 'Design Gallery', icon: Images },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [status, setStatus] = useState<{ gemini: boolean; cloudflare: boolean } | null>(null);
  const activeProjectTitle = useStudioStore((s) => s.activeProjectTitle);

  useEffect(() => {
    api
      .getDashboardStats()
      .then((d) => setStatus({ gemini: d.gemini_ready, cloudflare: d.cloudflare_ready }))
      .catch(() => setStatus(null));
  }, []);

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between bg-forest-950 px-5 py-6 text-cream-50">
      <div>
        <Link to="/" className="flex items-center gap-3 px-1">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest-800 text-brass-400 ring-1 ring-white/10">
            <Trees className="h-5 w-5" />
          </div>
          <div>
            <div className="font-display text-xl font-bold tracking-tight text-cream-50">
              GardenForge
            </div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-brass-400">
              3D AI Landscape Studio
            </div>
          </div>
        </Link>

        <div className="mt-6 rounded-xl border border-white/10 bg-forest-900/70 px-3.5 py-2.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-cream-200/70">
            Active Project
          </div>
          <div className="mt-0.5 truncate text-sm font-medium text-cream-50">
            {activeProjectTitle}
          </div>
        </div>

        <div className="mt-7 mb-2 px-2 text-[10px] font-bold uppercase tracking-[0.2em] text-cream-200/50">
          Workspace
        </div>

        <nav className="space-y-1.5">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-forest-800 text-white shadow-sm ring-1 ring-brass-500/40'
                    : 'text-cream-200/80 hover:bg-forest-900 hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0 text-brass-400" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="space-y-4 border-t border-white/10 pt-5">
        {status && (
          <div className="space-y-1.5 rounded-xl bg-forest-900/60 p-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-cream-200/75">Gemini 2.5 Vision</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  status.gemini
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-amber-500/20 text-amber-300'
                }`}
              >
                {status.gemini ? 'Ready' : 'Key Unset'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-cream-200/75">FLUX.2 Klein 9B</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  status.cloudflare
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-amber-500/20 text-amber-300'
                }`}
              >
                {status.cloudflare ? 'Ready' : 'Key Unset'}
              </span>
            </div>
          </div>
        )}

        <Link
          to="/"
          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-cream-200/75 transition hover:bg-forest-900 hover:text-white"
        >
          <Home className="h-4 w-4" />
          <span>Back to Landing Page</span>
        </Link>
        <div className="px-3 text-[11px] text-cream-200/50">GardenForge AI · v2.0 Unified</div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-cream-100 text-ink-900">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">{SidebarContent}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 shrink-0">{SidebarContent}</div>
          <div
            className="flex-1 bg-black/50 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-cream-200 bg-white/80 px-4 py-3 backdrop-blur lg:hidden">
          <Link to="/" className="font-display text-lg font-bold text-forest-900">
            🌿 GardenForge AI
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="rounded-lg border border-cream-200 p-2 text-forest-900"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </header>

        <main className="flex-1 p-5 sm:p-8">{children}</main>
      </div>
    </div>
  );
};
