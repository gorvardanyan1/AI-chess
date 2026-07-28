import { useEffect, useState } from 'react';

export function AnimatedBackground() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const particles = Array.from({ length: 18 }, (_, i) => i);

  return (
    <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
      {/* Ambient gradient orbs */}
      <div
        className="absolute -top-40 -left-20 w-[40rem] h-[40rem] rounded-full bg-accent-500/10 blur-[120px] animate-glow-pulse"
        style={{ animationDelay: '0s' }}
      />
      <div
        className="absolute top-1/3 -right-32 w-[32rem] h-[32rem] rounded-full bg-sage-500/10 blur-[100px] animate-glow-pulse"
        style={{ animationDelay: '2s' }}
      />
      <div
        className="absolute bottom-0 left-1/4 w-[28rem] h-[28rem] rounded-full bg-crimson-500/8 blur-[110px] animate-glow-pulse"
        style={{ animationDelay: '1s' }}
      />

      {/* Floating chess glyphs */}
      {mounted &&
        particles.map((i) => {
          const glyphs = ['♔', '♕', '♖', '♗', '♘', '♙', '♚', '♛', '♜', '♝', '♞', '♟'];
          const g = glyphs[i % glyphs.length];
          const left = (i * 53) % 100;
          const top = (i * 37) % 100;
          const size = 18 + ((i * 13) % 40);
          const delay = (i * 0.7) % 7;
          const dur = 6 + ((i * 3) % 6);
          const opacity = 0.04 + ((i * 7) % 8) / 100;
          return (
            <span
              key={i}
              className="piece-glyph absolute text-ink-400 animate-float-slow"
              style={{
                left: `${left}%`,
                top: `${top}%`,
                fontSize: `${size}px`,
                opacity,
                animationDelay: `${delay}s`,
                animationDuration: `${dur}s`,
              }}
            >
              {g}
            </span>
          );
        })}

      {/* Subtle grid overlay */}
      <div
        className="absolute inset-0 opacity-[0.025]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(245,166,35,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(245,166,35,0.4) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
        }}
      />
    </div>
  );
}
