import { ArrowRight, Sparkles, Trophy, Users, Zap, BookOpen, Target, Clock } from 'lucide-react';
import { AnimatedDemoBoard, ChessPiece } from '@/components/ChessBoard';
import type { Page } from '@/components/Navbar';

interface HomePageProps {
  onNavigate: (page: Page) => void;
}

export function HomePage({ onNavigate }: HomePageProps) {
  return (
    <div className="overflow-hidden">
      {/* HERO */}
      <section className="relative min-h-screen flex items-center pt-20 pb-16 px-5 sm:px-8">
        <div className="max-w-7xl mx-auto w-full grid lg:grid-cols-2 gap-12 items-center">
          {/* Left: copy */}
          <div className="text-center lg:text-left">
            <div
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass text-xs font-medium text-accent-300 mb-7 animate-fade-up"
              style={{ animationDelay: '0.1s' }}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Where strategy meets elegance</span>
            </div>

            <h1
              className="font-serif text-5xl sm:text-6xl lg:text-7xl font-semibold leading-[1.05] text-ink-50 text-balance animate-fade-up"
              style={{ animationDelay: '0.2s' }}
            >
              The timeless art of
              <span className="block gold-text mt-1">chess, reimagined.</span>
            </h1>

            <p
              className="mt-7 text-lg text-ink-300 max-w-xl mx-auto lg:mx-0 leading-relaxed animate-fade-up"
              style={{ animationDelay: '0.35s' }}
            >
              Step into a world where every move tells a story. Study legendary matches, refine your
              strategy, and challenge yourself against beautifully crafted opponents.
            </p>

            <div
              className="mt-9 flex flex-col sm:flex-row gap-4 justify-center lg:justify-start animate-fade-up"
              style={{ animationDelay: '0.5s' }}
            >
              <button
                onClick={() => onNavigate('options')}
                className="btn-gold px-7 py-3.5 inline-flex items-center justify-center gap-2 group"
              >
                Start Playing
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </button>
              <button
                onClick={() => onNavigate('games')}
                className="btn-ghost px-7 py-3.5 inline-flex items-center justify-center gap-2"
              >
                <BookOpen className="w-4 h-4" />
                Explore Games
              </button>
            </div>

            {/* Stats strip */}
            <div
              className="mt-12 grid grid-cols-3 gap-6 max-w-md mx-auto lg:mx-0 animate-fade-up"
              style={{ animationDelay: '0.65s' }}
            >
              {[
                { value: '1.2M+', label: 'Players' },
                { value: '50K+', label: 'Games' },
                { value: '400+', label: 'Puzzles' },
              ].map((s) => (
                <div key={s.label} className="text-center lg:text-left">
                  <div className="font-serif text-3xl font-semibold text-accent-300">{s.value}</div>
                  <div className="text-xs text-ink-400 mt-0.5 uppercase tracking-wider">{s.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: animated board */}
          <div className="relative flex justify-center lg:justify-end animate-scale-in" style={{ animationDelay: '0.4s' }}>
            <div className="relative">
              {/* Glow */}
              <div className="absolute -inset-8 bg-accent-500/20 blur-3xl rounded-full animate-glow-pulse" />
              <div className="absolute -inset-4 bg-gradient-to-tr from-accent-500/10 to-sage-500/10 blur-2xl rounded-2xl" />

              {/* Board frame */}
              <div className="relative p-3 rounded-2xl bg-gradient-to-br from-ink-800 to-ink-900 shadow-2xl ring-1 ring-ink-700/50">
                <AnimatedDemoBoard />
              </div>

              {/* Floating accent pieces */}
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

        {/* Scroll cue */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 hidden sm:flex flex-col items-center gap-2 text-ink-500 animate-float-medium">
          <span className="text-[10px] uppercase tracking-[0.2em]">Scroll</span>
          <div className="w-px h-8 bg-gradient-to-b from-accent-400/60 to-transparent" />
        </div>
      </section>

      {/* FEATURES */}
      <section className="relative py-24 px-5 sm:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-xs uppercase tracking-[0.3em] text-accent-400 mb-3 animate-fade-up">
              Why Gambit
            </p>
            <h2
              className="font-serif text-4xl sm:text-5xl font-semibold text-ink-50 text-balance animate-fade-up"
              style={{ animationDelay: '0.1s' }}
            >
              Crafted for players who love the game
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: Zap,
                title: 'Live Analysis',
                desc: 'Every move evaluated in real time with deep positional insight and suggested continuations.',
              },
              {
                icon: Trophy,
                title: 'Legendary Games',
                desc: 'Replay immortal encounters move by move, annotated by masters of the craft.',
              },
              {
                icon: Target,
                title: 'Tactical Puzzles',
                desc: 'Sharpen your vision with curated puzzles that adapt to your growing skill.',
              },
              {
                icon: Users,
                title: 'Play Anyone',
                desc: 'Challenge friends or match with opponents around the world at your level.',
              },
              {
                icon: Clock,
                title: 'Blitz to Classic',
                desc: 'Choose your tempo — from bullet to classical, find the rhythm that suits you.',
              },
              {
                icon: BookOpen,
                title: 'Learn the Openings',
                desc: 'Build a repertoire with guided openings, from the Italian to the Sicilian.',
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

      {/* QUOTE / MARQUEE */}
      <section className="relative py-20 px-5 sm:px-8">
        <div className="max-w-4xl mx-auto text-center">
          <div className="text-7xl text-accent-400/30 font-serif leading-none animate-fade-in">"</div>
          <blockquote
            className="font-serif text-3xl sm:text-4xl font-medium text-ink-100 leading-snug text-balance -mt-6 animate-fade-up"
            style={{ animationDelay: '0.15s' }}
          >
            Chess is the gymnasium of the mind.
          </blockquote>
          <p
            className="mt-5 text-ink-400 text-sm uppercase tracking-[0.2em] animate-fade-up"
            style={{ animationDelay: '0.3s' }}
          >
            — Blaise Pascal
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
                Your first move awaits
              </h2>
              <p className="mt-4 text-ink-300 max-w-lg mx-auto">
                Join over a million players. Set your preferences and sit at the board in under a minute.
              </p>
              <button
                onClick={() => onNavigate('options')}
                className="btn-gold px-8 py-4 mt-8 inline-flex items-center gap-2 group"
              >
                Configure Your Game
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
  return (
    <footer className="border-t border-ink-800/60 py-10 px-5 sm:px-8">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-ink-500">
        <div className="flex items-center gap-2">
          <ChessPiece type="k" color="w" size="sm" />
          <span className="font-serif text-lg text-ink-300">Gambit</span>
        </div>
        <p>Crafted with reverence for the royal game.</p>
      </div>
    </footer>
  );
}
