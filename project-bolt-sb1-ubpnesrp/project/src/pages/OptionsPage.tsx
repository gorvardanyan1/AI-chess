import { useState } from 'react';
import { Clock, Palette, Swords, Volume2, Monitor, Check, Play, RotateCcw } from 'lucide-react';
import { ChessBoard, ChessPiece, type Square } from '@/components/ChessBoard';

type TimeControl = 'bullet' | 'blitz' | 'rapid' | 'classical';
type Difficulty = 'easy' | 'medium' | 'hard' | 'expert';
type Theme = 'walnut' | 'marble' | 'midnight' | 'forest';
type Side = 'white' | 'black' | 'random';

const TIME_CONTROLS: { id: TimeControl; label: string; time: string; desc: string }[] = [
  { id: 'bullet', label: 'Bullet', time: '1+0', desc: 'Lightning reflexes' },
  { id: 'blitz', label: 'Blitz', time: '5+0', desc: 'Fast and sharp' },
  { id: 'rapid', label: 'Rapid', time: '15+10', desc: 'Time to think' },
  { id: 'classical', label: 'Classical', time: '30+0', desc: 'Deep strategy' },
];

const DIFFICULTIES: { id: Difficulty; label: string; elo: string }[] = [
  { id: 'easy', label: 'Beginner', elo: '~800' },
  { id: 'medium', label: 'Casual', elo: '~1400' },
  { id: 'hard', label: 'Advanced', elo: '~1900' },
  { id: 'expert', label: 'Master', elo: '~2400' },
];

const THEMES: { id: Theme; label: string; light: string; dark: string }[] = [
  { id: 'walnut', label: 'Walnut', light: '#eaddc4', dark: '#9c6b3f' },
  { id: 'marble', label: 'Marble', light: '#f0f0ec', dark: '#8a8a86' },
  { id: 'midnight', label: 'Midnight', light: '#b8c4d8', dark: '#3a4a6a' },
  { id: 'forest', label: 'Forest', light: '#e8e8c8', dark: '#5a7a4a' },
];

const PREVIEW: Square[][] = (() => {
  const back: ('r' | 'n' | 'b' | 'q' | 'k')[] = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
  const board: Square[][] = Array.from({ length: 8 }, () =>
    Array.from({ length: 8 }, () => ({ piece: null as Square['piece'] }))
  );
  for (let i = 0; i < 8; i++) {
    board[0][i].piece = { type: back[i], color: 'b' as const };
    board[1][i].piece = { type: 'p' as const, color: 'b' as const };
    board[6][i].piece = { type: 'p' as const, color: 'w' as const };
    board[7][i].piece = { type: back[i], color: 'w' as const };
  }
  return board;
})();

export function OptionsPage() {
  const [time, setTime] = useState<TimeControl>('rapid');
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [theme, setTheme] = useState<Theme>('walnut');
  const [side, setSide] = useState<Side>('white');
  const [sound, setSound] = useState(true);
  const [coords, setCoords] = useState(true);
  const [highlight, setHighlight] = useState(true);
  const [autoPromote, setAutoPromote] = useState(false);
  const [ready, setReady] = useState(false);

  const selectedTheme = THEMES.find((t) => t.id === theme)!;

  return (
    <div className="pt-24 pb-20 px-5 sm:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <p className="text-xs uppercase tracking-[0.3em] text-accent-400 mb-3 animate-fade-up">
            Configure
          </p>
          <h1
            className="font-serif text-5xl sm:text-6xl font-semibold text-ink-50 animate-fade-up"
            style={{ animationDelay: '0.1s' }}
          >
            Set the Board
          </h1>
          <p
            className="mt-4 text-ink-300 max-w-xl mx-auto animate-fade-up"
            style={{ animationDelay: '0.2s' }}
          >
            Tailor every detail to your style, then sit down and play.
          </p>
        </div>

        <div className="grid lg:grid-cols-[1fr_380px] gap-8">
          {/* Settings */}
          <div className="space-y-6">
            {/* Time control */}
            <Section icon={Clock} title="Time Control" delay={0.3}>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {TIME_CONTROLS.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setTime(t.id)}
                    className={`relative p-4 rounded-2xl border text-left transition-all duration-300 ${
                      time === t.id
                        ? 'border-accent-400 bg-accent-500/10'
                        : 'border-ink-700/50 bg-ink-900/30 hover:border-ink-600'
                    }`}
                  >
                    <div className="font-serif text-2xl font-semibold text-ink-50">{t.label}</div>
                    <div className="text-accent-300 font-mono text-sm mt-0.5">{t.time}</div>
                    <div className="text-xs text-ink-400 mt-1">{t.desc}</div>
                    {time === t.id && (
                      <span className="absolute top-3 right-3 w-5 h-5 rounded-full bg-accent-400 flex items-center justify-center animate-scale-in">
                        <Check className="w-3 h-3 text-ink-950" />
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </Section>

            {/* Difficulty */}
            <Section icon={Swords} title="Opponent" delay={0.4}>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {DIFFICULTIES.map((d) => (
                  <button
                    key={d.id}
                    onClick={() => setDifficulty(d.id)}
                    className={`relative p-4 rounded-2xl border text-center transition-all duration-300 ${
                      difficulty === d.id
                        ? 'border-accent-400 bg-accent-500/10'
                        : 'border-ink-700/50 bg-ink-900/30 hover:border-ink-600'
                    }`}
                  >
                    <div className="font-serif text-lg font-semibold text-ink-50">{d.label}</div>
                    <div className="text-xs text-ink-400 mt-1">{d.elo} ELO</div>
                    {difficulty === d.id && (
                      <span className="absolute top-3 right-3 w-5 h-5 rounded-full bg-accent-400 flex items-center justify-center animate-scale-in">
                        <Check className="w-3 h-3 text-ink-950" />
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </Section>

            {/* Side */}
            <Section icon={ChessPieceIcon} title="Your Side" delay={0.5}>
              <div className="grid grid-cols-3 gap-3">
                {([
                  { id: 'white', label: 'White', piece: { type: 'k' as const, color: 'w' as const } },
                  { id: 'random', label: 'Random', piece: null },
                  { id: 'black', label: 'Black', piece: { type: 'k' as const, color: 'b' as const } },
                ] as { id: Side; label: string; piece: { type: 'k'; color: 'w' | 'b' } | null }[]).map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setSide(s.id)}
                    className={`p-5 rounded-2xl border flex flex-col items-center gap-2 transition-all duration-300 ${
                      side === s.id
                        ? 'border-accent-400 bg-accent-500/10'
                        : 'border-ink-700/50 bg-ink-900/30 hover:border-ink-600'
                    }`}
                  >
                    {s.piece ? (
                      <ChessPiece type={s.piece.type} color={s.piece.color} size="lg" />
                    ) : (
                      <span className="text-4xl text-ink-400">?</span>
                    )}
                    <span className="text-sm font-medium text-ink-200">{s.label}</span>
                  </button>
                ))}
              </div>
            </Section>

            {/* Board theme */}
            <Section icon={Palette} title="Board Theme" delay={0.6}>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {THEMES.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setTheme(t.id)}
                    className={`p-3 rounded-2xl border transition-all duration-300 ${
                      theme === t.id
                        ? 'border-accent-400 bg-accent-500/10'
                        : 'border-ink-700/50 bg-ink-900/30 hover:border-ink-600'
                    }`}
                  >
                    <div className="grid grid-cols-4 grid-rows-2 rounded-lg overflow-hidden mb-2 h-16">
                      {Array.from({ length: 8 }, (_, idx) => {
                        const r = Math.floor(idx / 4);
                        const c = idx % 4;
                        const isDark = (r + c) % 2 === 1;
                        return (
                          <div
                            key={idx}
                            style={{ backgroundColor: isDark ? t.dark : t.light }}
                          />
                        );
                      })}
                    </div>
                    <div className="text-sm font-medium text-ink-200 text-center">{t.label}</div>
                    {theme === t.id && (
                      <span className="absolute top-2 right-2 w-4 h-4 rounded-full bg-accent-400 flex items-center justify-center">
                        <Check className="w-2.5 h-2.5 text-ink-950" />
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </Section>

            {/* Toggles */}
            <Section icon={Monitor} title="Preferences" delay={0.7}>
              <div className="space-y-1">
                <Toggle label="Move sounds" desc="Soft click on every move" value={sound} onChange={setSound} icon={Volume2} />
                <Toggle label="Board coordinates" desc="Show files and ranks" value={coords} onChange={setCoords} icon={Monitor} />
                <Toggle label="Highlight last move" desc="Glow the from and to squares" value={highlight} onChange={setHighlight} icon={Palette} />
                <Toggle label="Auto-promote to queen" desc="Skip the promotion picker" value={autoPromote} onChange={setAutoPromote} icon={Swords} />
              </div>
            </Section>
          </div>

          {/* Preview / start panel */}
          <div className="lg:sticky lg:top-24 h-fit">
            <div className="glass-card rounded-3xl p-6 animate-scale-in" style={{ animationDelay: '0.4s' }}>
              <h3 className="text-xs uppercase tracking-[0.2em] text-ink-400 mb-4">Live Preview</h3>

              {/* Themed board */}
              <div className="rounded-2xl overflow-hidden ring-1 ring-ink-700/50 shadow-xl mb-5">
                <div className="grid grid-cols-8">
                  {PREVIEW.map((row, r) =>
                    row.map((sq, c) => {
                      const isDark = (r + c) % 2 === 1;
                      return (
                        <div
                          key={`${r}-${c}`}
                          className="aspect-square flex items-center justify-center"
                          style={{ backgroundColor: isDark ? selectedTheme.dark : selectedTheme.light }}
                        >
                          {sq.piece && (
                            <span
                              className={`piece-glyph text-[clamp(14px,3.5vw,28px)] ${
                                sq.piece.color === 'w' ? 'piece-white' : 'piece-black'
                              }`}
                            >
                              {sq.piece.color === 'w'
                                ? { k: '♔', q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' }[sq.piece.type]
                                : { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }[sq.piece.type]}
                            </span>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Summary */}
              <div className="space-y-2.5 mb-5">
                <SummaryRow label="Time" value={TIME_CONTROLS.find((t) => t.id === time)!.label} />
                <SummaryRow label="Opponent" value={DIFFICULTIES.find((d) => d.id === difficulty)!.label} />
                <SummaryRow label="Side" value={side === 'random' ? 'Random' : side === 'white' ? 'White' : 'Black'} />
                <SummaryRow label="Theme" value={selectedTheme.label} />
                <SummaryRow label="Sounds" value={sound ? 'On' : 'Off'} />
              </div>

              {/* Start button */}
              <button
                onClick={() => setReady(true)}
                className="btn-gold w-full py-4 inline-flex items-center justify-center gap-2 group text-base"
              >
                <Play className="w-5 h-5 transition-transform group-hover:scale-110" />
                Start Game
              </button>
              <button
                onClick={() => {
                  setTime('rapid');
                  setDifficulty('medium');
                  setTheme('walnut');
                  setSide('white');
                  setSound(true);
                  setCoords(true);
                  setHighlight(true);
                  setAutoPromote(false);
                }}
                className="btn-ghost w-full py-3 mt-3 inline-flex items-center justify-center gap-2 text-sm"
              >
                <RotateCcw className="w-4 h-4" />
                Reset to Defaults
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Ready modal */}
      {ready && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 animate-fade-in">
          <div className="absolute inset-0 bg-ink-950/80 backdrop-blur-sm" onClick={() => setReady(false)} />
          <div className="relative glass-card rounded-3xl p-10 max-w-md w-full text-center animate-scale-in">
            <div className="flex justify-center mb-5">
              <div className="relative">
                <ChessPiece type="k" color="w" size="xl" glow className="animate-float-medium" />
              </div>
            </div>
            <h2 className="font-serif text-3xl font-semibold text-ink-50">Your table is ready</h2>
            <p className="text-ink-300 mt-3">
              {TIME_CONTROLS.find((t) => t.id === time)!.label} ·{' '}
              {DIFFICULTIES.find((d) => d.id === difficulty)!.label} ·{' '}
              {side === 'random' ? 'Random side' : side === 'white' ? 'White' : 'Black'}
            </p>
            <p className="text-ink-400 text-sm mt-2">
              The full game board is coming soon — your settings are saved.
            </p>
            <button onClick={() => setReady(false)} className="btn-gold w-full py-3 mt-7">
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Section({
  icon: Icon,
  title,
  delay,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  delay: number;
  children: React.ReactNode;
}) {
  return (
    <div
      className="glass-card rounded-3xl p-6 sm:p-7 animate-fade-up"
      style={{ animationDelay: `${delay}s` }}
    >
      <div className="flex items-center gap-2.5 mb-5">
        <div className="w-9 h-9 rounded-xl bg-accent-500/15 flex items-center justify-center">
          <Icon className="w-4.5 h-4.5 text-accent-400" />
        </div>
        <h2 className="font-serif text-2xl font-semibold text-ink-50">{title}</h2>
      </div>
      {children}
    </div>
  );
}

function Toggle({
  label,
  desc,
  value,
  onChange,
  icon: Icon,
}: {
  label: string;
  desc: string;
  value: boolean;
  onChange: (v: boolean) => void;
  icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <button
      onClick={() => onChange(!value)}
      className="w-full flex items-center justify-between py-3.5 px-2 rounded-xl hover:bg-ink-800/40 transition-colors text-left"
    >
      <div className="flex items-center gap-3">
        <Icon className="w-4 h-4 text-ink-400" />
        <div>
          <div className="text-sm font-medium text-ink-100">{label}</div>
          <div className="text-xs text-ink-400">{desc}</div>
        </div>
      </div>
      <div
        className={`relative w-11 h-6 rounded-full transition-colors duration-300 ${
          value ? 'bg-accent-400' : 'bg-ink-700'
        }`}
      >
        <div
          className={`absolute top-0.5 w-5 h-5 rounded-full bg-ink-50 shadow-md transition-transform duration-300 ${
            value ? 'translate-x-5' : 'translate-x-0.5'
          }`}
        />
      </div>
    </button>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-ink-400">{label}</span>
      <span className="text-ink-100 font-medium">{value}</span>
    </div>
  );
}

function ChessPieceIcon({ className }: { className?: string }) {
  return <ChessPiece type="k" color="w" size="sm" className={className} />;
}
