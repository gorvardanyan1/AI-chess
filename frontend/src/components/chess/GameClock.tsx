import { useEffect, useState } from 'react';

interface GameClockProps {
  label: string;
  secondsRemaining: number;
  isRunning: boolean;
  isLow: boolean;
}

function formatClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.round(totalSeconds));
  const minutes = Math.floor(clamped / 60);
  const seconds = clamped % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

/** Ticks down locally between server updates so the clock feels live rather
 * than jumping only when a `gameMove` event arrives. Resyncs to the
 * authoritative value whenever `secondsRemaining` changes (i.e. on every move). */
export function GameClock({ label, secondsRemaining, isRunning, isLow }: GameClockProps) {
  const [displaySeconds, setDisplaySeconds] = useState(secondsRemaining);

  useEffect(() => {
    setDisplaySeconds(secondsRemaining);
  }, [secondsRemaining]);

  useEffect(() => {
    if (!isRunning) return;
    const interval = setInterval(() => {
      setDisplaySeconds((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [isRunning]);

  const critical = displaySeconds <= 10 && isRunning;

  return (
    <div
      className={`flex items-center justify-between px-4 py-2.5 rounded-xl border transition-colors ${
        isRunning
          ? critical
            ? 'border-crimson-500/60 bg-crimson-500/10'
            : 'border-accent-400/50 bg-accent-500/10'
          : 'border-ink-700/50 bg-ink-900/30'
      }`}
    >
      <span className="text-xs uppercase tracking-wider text-ink-400">{label}</span>
      <span
        className={`font-mono text-lg font-semibold ${
          critical ? 'text-crimson-400' : isRunning ? 'text-accent-300' : isLow ? 'text-crimson-400' : 'text-ink-200'
        }`}
      >
        {formatClock(displaySeconds)}
      </span>
    </div>
  );
}
