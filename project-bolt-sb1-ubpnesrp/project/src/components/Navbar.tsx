import { Crown, Menu, X, LogOut, User as UserIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth';

export type Page = 'home' | 'games' | 'options' | 'auth';

interface NavbarProps {
  page: Page;
  onNavigate: (page: Page) => void;
}

export function Navbar({ page, onNavigate }: NavbarProps) {
  const { user, signOut } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const links: { id: Page; label: string }[] = [
    { id: 'home', label: 'Home' },
    { id: 'games', label: 'Games' },
    { id: 'options', label: 'Options' },
  ];

  const go = (p: Page) => {
    onNavigate(p);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSignOut = async () => {
    await signOut();
    go('home');
  };

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-500 ${
        scrolled ? 'glass shadow-lg shadow-ink-950/50' : 'bg-transparent'
      }`}
    >
      <nav className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
        <button onClick={() => go('home')} className="flex items-center gap-2.5 group">
          <span className="relative">
            <Crown className="w-7 h-7 text-accent-400 transition-transform duration-500 group-hover:rotate-12 group-hover:scale-110" />
            <span className="absolute inset-0 bg-accent-400/40 blur-md -z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          </span>
          <span className="font-serif text-2xl font-semibold tracking-wide text-ink-50">
            Gambit
          </span>
        </button>

        <div className="hidden md:flex items-center gap-9">
          {links.map((l) => (
            <button
              key={l.id}
              onClick={() => go(l.id)}
              className={`nav-link text-sm font-medium tracking-wide ${page === l.id ? 'active' : ''}`}
            >
              {l.label}
            </button>
          ))}
          {user ? (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full glass">
                <UserIcon className="w-4 h-4 text-accent-400" />
                <span className="text-sm text-ink-200 max-w-[140px] truncate">
                  {user.email}
                </span>
              </div>
              <button
                onClick={handleSignOut}
                className="btn-ghost px-4 py-2 text-sm inline-flex items-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          ) : (
            <button onClick={() => go('auth')} className="btn-gold px-5 py-2 text-sm">
              Sign In
            </button>
          )}
        </div>

        <button
          onClick={() => setMobileOpen((v) => !v)}
          className="md:hidden text-ink-200 p-2"
          aria-label="Menu"
        >
          {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </nav>

      {/* Mobile menu */}
      <div
        className={`md:hidden overflow-hidden transition-all duration-400 ${
          mobileOpen ? 'max-h-96' : 'max-h-0'
        }`}
      >
        <div className="glass px-5 py-4 flex flex-col gap-3">
          {links.map((l) => (
            <button
              key={l.id}
              onClick={() => go(l.id)}
              className={`text-left py-2 text-base font-medium ${
                page === l.id ? 'text-accent-400' : 'text-ink-200'
              }`}
            >
              {l.label}
            </button>
          ))}
          {user ? (
            <>
              <div className="flex items-center gap-2 py-2 text-sm text-ink-300">
                <UserIcon className="w-4 h-4 text-accent-400" />
                <span className="truncate">{user.email}</span>
              </div>
              <button
                onClick={handleSignOut}
                className="btn-ghost px-5 py-2.5 text-sm inline-flex items-center gap-1.5 justify-center"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </>
          ) : (
            <button onClick={() => go('auth')} className="btn-gold px-5 py-2.5 text-sm mt-1">
              Sign In
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
