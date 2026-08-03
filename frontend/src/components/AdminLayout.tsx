import { ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Users, Settings, LogOut, Crown, Ban, Puzzle, Layers } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';

interface AdminLayoutProps {
  children: ReactNode;
}

const NAV_ITEMS = [
  { to: '/admin', end: true, icon: LayoutDashboard, labelKey: 'admin.dashboard' },
  { to: '/admin/users', end: false, icon: Users, labelKey: 'admin.users' },
  { to: '/admin/levels', end: false, icon: Layers, labelKey: 'levels.navLabel' },
  { to: '/admin/puzzles', end: false, icon: Puzzle, labelKey: 'puzzles.navLabel' },
  { to: '/admin/blocked-emails', end: false, icon: Ban, labelKey: 'admin.blockedEmails' },
  { to: '/admin/settings', end: false, icon: Settings, labelKey: 'admin.settings' },
];

export function AdminLayout({ children }: AdminLayoutProps) {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    void navigate('/login');
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-ink-950">
      <aside className="w-full md:w-64 shrink-0 md:min-h-screen border-b md:border-b-0 md:border-r border-ink-800/60 bg-ink-900/40 backdrop-blur-xl flex flex-col md:sticky md:top-0">
        <div className="flex items-center justify-between md:block px-6 py-5 border-b border-ink-800/60">
          <button onClick={() => void navigate('/')} className="flex items-center gap-2 group">
            <Crown className="w-6 h-6 text-accent-400 transition-transform duration-300 group-hover:rotate-12" />
            <span className="font-serif text-xl font-semibold text-ink-50">{t('common.appName')}</span>
          </button>
          <span className="hidden md:block text-[10px] uppercase tracking-[0.2em] text-accent-400 font-semibold mt-1">
            {t('nav.admin')}
          </span>
        </div>

        <nav className="flex md:flex-col overflow-x-auto md:overflow-visible px-2 md:px-3 py-2 md:py-4 md:flex-1">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium whitespace-nowrap transition-all duration-200 ${
                  isActive
                    ? 'bg-accent-500/15 text-accent-300'
                    : 'text-ink-300 hover:text-ink-50 hover:bg-ink-800/40'
                }`
              }
            >
              <item.icon className="w-[18px] h-[18px] shrink-0" />
              {/* Long translations (hy/ru) would otherwise push past the
                  fixed-width sidebar; truncate and keep the full text in the
                  tooltip. */}
              <span className="md:truncate md:min-w-0" title={t(item.labelKey)}>
                {t(item.labelKey)}
              </span>
            </NavLink>
          ))}
        </nav>

        <div className="hidden md:flex items-center justify-between gap-2 px-4 py-4 border-t border-ink-800/60">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-ink-100 truncate">{user?.username}</p>
            <p className="text-[10px] uppercase tracking-wider text-accent-400 font-mono">{user?.role}</p>
          </div>
          <button
            onClick={handleLogout}
            title={t('admin.logOut')}
            className="w-9 h-9 rounded-lg border border-ink-700 text-ink-300 flex items-center justify-center hover:bg-crimson-500/20 hover:border-crimson-500/50 hover:text-crimson-300 transition-all duration-200 shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 sm:py-10">{children}</div>
      </main>
    </div>
  );
}
