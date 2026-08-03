import { Crown, Menu, X, LogOut, User as UserIcon, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { LanguageSwitcher } from './LanguageSwitcher';

const LINKS = [
  { to: '/', labelKey: 'nav.home', end: true },
  { to: '/games', labelKey: 'nav.games', end: false },
  { to: '/play', labelKey: 'nav.play', end: false },
];

const AUTHED_LINKS = [
  { to: '/tutorial', labelKey: 'nav.tutorial', end: false },
  { to: '/history', labelKey: 'nav.history', end: false },
];

export function Navbar() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  function go(to: string) {
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    void navigate(to);
  }

  function handleSignOut() {
    logout();
    go('/login');
  }

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-500 ${
        scrolled ? 'glass shadow-lg shadow-ink-950/50' : 'bg-transparent'
      }`}
    >
      <nav className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
        <button onClick={() => go('/')} className="flex items-center gap-2.5 group">
          <span className="relative">
            <Crown className="w-7 h-7 text-accent-400 transition-transform duration-500 group-hover:rotate-12 group-hover:scale-110" />
            <span className="absolute inset-0 bg-accent-400/40 blur-md -z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          </span>
          <span className="font-serif text-2xl font-semibold tracking-wide text-ink-50">
            {t('common.appName')}
          </span>
        </button>

        <div className="hidden md:flex items-center gap-9">
          {LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) => `nav-link text-sm font-medium tracking-wide ${isActive ? 'active' : ''}`}
            >
              {t(l.labelKey)}
            </NavLink>
          ))}
          {user &&
            AUTHED_LINKS.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                className={({ isActive }) => `nav-link text-sm font-medium tracking-wide ${isActive ? 'active' : ''}`}
              >
                {t(l.labelKey)}
              </NavLink>
            ))}
          {user?.role === 'admin' && (
            <NavLink
              to="/admin"
              className={({ isActive }) => `nav-link text-sm font-medium tracking-wide inline-flex items-center gap-1.5 ${isActive ? 'active' : ''}`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              {t('nav.admin')}
            </NavLink>
          )}
          <LanguageSwitcher />
          {user ? (
            <div className="flex items-center gap-3">
              <NavLink
                to="/profile"
                title={t('nav.profile')}
                className={({ isActive }) =>
                  `flex items-center gap-2 px-3 py-1.5 rounded-full glass transition-colors hover:border-accent-400/60 ${
                    isActive ? 'border-accent-400/60' : ''
                  }`
                }
              >
                <UserIcon className="w-4 h-4 text-accent-400" />
                <span className="text-sm text-ink-200 max-w-[140px] truncate">
                  {user.username}
                </span>
              </NavLink>
              <button
                onClick={handleSignOut}
                className="btn-ghost px-4 py-2 text-sm inline-flex items-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                {t('nav.signOut')}
              </button>
            </div>
          ) : (
            <button onClick={() => go('/login')} className="btn-gold px-5 py-2 text-sm">
              {t('nav.signIn')}
            </button>
          )}
        </div>

        <button
          onClick={() => setMobileOpen((v) => !v)}
          className="md:hidden text-ink-200 p-2"
          aria-label={t('nav.menu')}
        >
          {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </nav>

      <div
        className={`md:hidden overflow-hidden transition-all duration-400 ${
          mobileOpen ? 'max-h-[32rem]' : 'max-h-0'
        }`}
      >
        <div className="glass px-5 py-4 flex flex-col gap-3">
          {LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) => `text-left py-2 text-base font-medium ${isActive ? 'text-accent-400' : 'text-ink-200'}`}
            >
              {t(l.labelKey)}
            </NavLink>
          ))}
          {user &&
            AUTHED_LINKS.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) => `text-left py-2 text-base font-medium ${isActive ? 'text-accent-400' : 'text-ink-200'}`}
              >
                {t(l.labelKey)}
              </NavLink>
            ))}
          {user?.role === 'admin' && (
            <NavLink
              to="/admin"
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) => `text-left py-2 text-base font-medium inline-flex items-center gap-1.5 ${isActive ? 'text-accent-400' : 'text-ink-200'}`}
            >
              <ShieldCheck className="w-4 h-4" />
              {t('nav.admin')}
            </NavLink>
          )}
          {user ? (
            <>
              <NavLink
                to="/profile"
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2 py-2 text-base font-medium ${isActive ? 'text-accent-400' : 'text-ink-200'}`
                }
              >
                <UserIcon className="w-4 h-4 text-accent-400" />
                <span className="truncate">{user.username}</span>
              </NavLink>
              <button
                onClick={handleSignOut}
                className="btn-ghost px-5 py-2.5 text-sm inline-flex items-center gap-1.5 justify-center"
              >
                <LogOut className="w-3.5 h-3.5" />
                {t('nav.signOut')}
              </button>
            </>
          ) : (
            <button onClick={() => go('/login')} className="btn-gold px-5 py-2.5 text-sm mt-1">
              {t('nav.signIn')}
            </button>
          )}
          <div className="pt-2 mt-1 border-t border-ink-800/60">
            <LanguageSwitcher variant="wide" />
          </div>
        </div>
      </div>
    </header>
  );
}
