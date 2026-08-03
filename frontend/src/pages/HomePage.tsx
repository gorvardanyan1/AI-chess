import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Sparkles, Trophy, Users, Zap, BookOpen, Target, Clock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AnimatedDemoBoard } from '../components/AnimatedDemoBoard';
import { ChessPiece } from '../components/ChessPiece';
import { apiService } from '../services/api.service';
import { useAuth } from '../context/AuthContext';
import type { PublicStats } from '../types/admin.types';

export function HomePage() {
  const { t, i18n } = useTranslation();
  // Thousands separators differ by language, so the stat counters are grouped
  // for the active locale rather than the browser's default.
  const locale = i18n.resolvedLanguage;
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [stats, setStats] = useState<PublicStats | null>(null);

  useEffect(() => {
    apiService
      .getPublicStats()
      .then((res) => {
        if (res.success && res.data) setStats(res.data);
      })
      .catch(() => undefined);
  }, []);

  function goToPlay() {
    void navigate(isAuthenticated ? '/play' : '/login');
  }

  return (
    <div className="overflow-hidden">
      {/* HERO */}
      <section className="relative min-h-screen flex items-center pt-20 pb-16 px-5 sm:px-8">
        <div className="max-w-7xl mx-auto w-full grid lg:grid-cols-2 gap-12 items-center">
          <div className="text-center lg:text-left">
            <div
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass text-xs font-medium text-accent-300 mb-7 animate-fade-up"
              style={{ animationDelay: '0.1s' }}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t('home.badge')}</span>
            </div>

            <h1
              className="font-serif text-5xl sm:text-6xl lg:text-7xl font-semibold leading-[1.05] text-ink-50 text-balance animate-fade-up"
              style={{ animationDelay: '0.2s' }}
            >
              {t('home.titleLine1')}
              <span className="block gold-text mt-1">{t('home.titleLine2')}</span>
            </h1>

            <p
              className="mt-7 text-lg text-ink-300 max-w-xl mx-auto lg:mx-0 leading-relaxed animate-fade-up"
              style={{ animationDelay: '0.35s' }}
            >
              {t('home.subtitle')}
            </p>

            <div
              className="mt-9 flex flex-col sm:flex-row gap-4 justify-center lg:justify-start animate-fade-up"
              style={{ animationDelay: '0.5s' }}
            >
              <button onClick={goToPlay} className="btn-gold px-7 py-3.5 inline-flex items-center justify-center gap-2 group">
                {t('home.startPlaying')}
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </button>
              <button
                onClick={() => void navigate('/games')}
                className="btn-ghost px-7 py-3.5 inline-flex items-center justify-center gap-2"
              >
                <BookOpen className="w-4 h-4" />
                {t('home.exploreGames')}
              </button>
            </div>

            <div
              className="mt-12 grid grid-cols-3 gap-6 max-w-md mx-auto lg:mx-0 animate-fade-up"
              style={{ animationDelay: '0.65s' }}
            >
              {[
                { value: stats ? stats.totalPlayers.toLocaleString(locale) : '—', label: t('home.statPlayers') },
                { value: stats ? stats.totalGames.toLocaleString(locale) : '—', label: t('home.statGames') },
                { value: stats ? stats.gamesInProgress.toLocaleString(locale) : '—', label: t('home.statInProgress') },
              ].map((s) => (
                <div key={s.label} className="text-center lg:text-left">
                  <div className="font-serif text-3xl font-semibold text-accent-300">{s.value}</div>
                  <div className="text-xs text-ink-400 mt-0.5 uppercase tracking-wider">{s.label}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="relative flex justify-center lg:justify-end animate-scale-in" style={{ animationDelay: '0.4s' }}>
            <div className="relative">
              <div className="absolute -inset-8 bg-accent-500/20 blur-3xl rounded-full animate-glow-pulse" />
              <div className="absolute -inset-4 bg-gradient-to-tr from-accent-500/10 to-sage-500/10 blur-2xl rounded-2xl" />

              <div className="relative p-3 rounded-2xl bg-gradient-to-br from-ink-800 to-ink-900 shadow-2xl ring-1 ring-ink-700/50">
                <AnimatedDemoBoard />
              </div>

              <div className="absolute -top-6 -left-6 animate-float-medium">
                <div className="glass rounded-full w-14 h-14 flex items-center justify-center">
                  <ChessPiece type="n" color="w" size="md" glow />
                </div>
              </div>
              <div className="absolute -bottom-5 -right-4 animate-float-slow" style={{ animationDelay: '1.5s' }}>
                <div className="glass rounded-full w-12 h-12 flex items-center justify-center">
                  <ChessPiece type="q" color="b" size="sm" />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 hidden sm:flex flex-col items-center gap-2 text-ink-500 animate-float-medium">
          <span className="text-[10px] uppercase tracking-[0.2em]">{t('home.scroll')}</span>
          <div className="w-px h-8 bg-gradient-to-b from-accent-400/60 to-transparent" />
        </div>
      </section>

      {/* FEATURES */}
      <section className="relative py-24 px-5 sm:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-xs uppercase tracking-[0.3em] text-accent-400 mb-3 animate-fade-up">{t('home.whyTitle')}</p>
            <h2
              className="font-serif text-4xl sm:text-5xl font-semibold text-ink-50 text-balance animate-fade-up"
              style={{ animationDelay: '0.1s' }}
            >
              {t('home.whyHeading')}
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: Zap,
                title: t('home.features.engineTitle'),
                desc: t('home.features.engineDesc'),
              },
              {
                icon: Trophy,
                title: t('home.features.aiTitle'),
                desc: t('home.features.aiDesc'),
              },
              {
                icon: Users,
                title: t('home.features.multiplayerTitle'),
                desc: t('home.features.multiplayerDesc'),
              },
              {
                icon: Clock,
                title: t('home.features.tempoTitle'),
                desc: t('home.features.tempoDesc'),
              },
              {
                icon: Target,
                title: t('home.features.reconnectTitle'),
                desc: t('home.features.reconnectDesc'),
              },
              {
                icon: BookOpen,
                title: t('home.features.classicsTitle'),
                desc: t('home.features.classicsDesc'),
              },
            ].map((f, i) => (
              <div
                key={f.title}
                className="glass-card rounded-2xl p-7 group hover:border-accent-400/40 transition-all duration-400 hover:-translate-y-1 animate-fade-up"
                style={{ animationDelay: `${0.1 + i * 0.08}s` }}
              >
                <div className="w-12 h-12 rounded-xl bg-accent-500/15 flex items-center justify-center mb-5 group-hover:bg-accent-500/25 transition-colors duration-400">
                  <f.icon className="w-6 h-6 text-accent-400" />
                </div>
                <h3 className="font-serif text-2xl font-semibold text-ink-50 mb-2">{f.title}</h3>
                <p className="text-ink-300 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* QUOTE */}
      <section className="relative py-20 px-5 sm:px-8">
        <div className="max-w-4xl mx-auto text-center">
          <div className="text-7xl text-accent-400/30 font-serif leading-none animate-fade-in">"</div>
          <blockquote
            className="font-serif text-3xl sm:text-4xl font-medium text-ink-100 leading-snug text-balance -mt-6 animate-fade-up"
            style={{ animationDelay: '0.15s' }}
          >
            {t('home.quote')}
          </blockquote>
          <p className="mt-5 text-ink-400 text-sm uppercase tracking-[0.2em] animate-fade-up" style={{ animationDelay: '0.3s' }}>
            {t('home.quoteAuthor')}
          </p>
        </div>
      </section>

      {/* CTA */}
      <section className="relative py-24 px-5 sm:px-8">
        <div className="max-w-5xl mx-auto">
          <div className="relative glass-card rounded-3xl p-10 sm:p-14 text-center overflow-hidden animate-scale-in">
            <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-80 h-80 bg-accent-500/15 blur-3xl rounded-full" />
            <div className="relative">
              <div className="flex justify-center gap-1 mb-6">
                <ChessPiece type="k" color="w" size="lg" className="animate-float-slow" />
                <ChessPiece type="q" color="b" size="lg" className="animate-float-medium" />
              </div>
              <h2 className="font-serif text-4xl sm:text-5xl font-semibold text-ink-50 text-balance">
                {t('home.ctaHeading')}
              </h2>
              <p className="mt-4 text-ink-300 max-w-lg mx-auto">
                {t('home.ctaSubtitle')}
              </p>
              <button onClick={goToPlay} className="btn-gold px-8 py-4 mt-8 inline-flex items-center gap-2 group">
                {t('home.ctaButton')}
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </button>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}

function Footer() {
  const { t } = useTranslation();
  return (
    <footer className="border-t border-ink-800/60 py-10 px-5 sm:px-8">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-ink-500">
        <div className="flex items-center gap-2">
          <ChessPiece type="k" color="w" size="sm" />
          <span className="font-serif text-lg text-ink-300">{t('common.appName')}</span>
        </div>
        <p>{t('home.footerTagline')}</p>
      </div>
    </footer>
  );
}
