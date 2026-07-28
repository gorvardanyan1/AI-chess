import { useState } from 'react';
import { AuthForm } from '@/components/AuthForm';
import { AnimatedBackground } from '@/components/AnimatedBackground';
import { ChessPiece } from '@/components/ChessBoard';
import type { Page } from '@/components/Navbar';

interface AuthPageProps {
  onNavigate: (page: Page) => void;
}

export function AuthPage({ onNavigate }: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');

  return (
    <div className="relative min-h-screen flex items-center justify-center px-5 py-24">
      <AnimatedBackground />
      <div className="relative w-full">
        {/* Floating decorative pieces */}
        <div className="hidden lg:block absolute left-10 top-1/4 animate-float-slow opacity-30 pointer-events-none">
          <ChessPiece type="n" color="w" size="xl" />
        </div>
        <div
          className="hidden lg:block absolute right-12 bottom-1/4 animate-float-medium opacity-30 pointer-events-none"
          style={{ animationDelay: '1.5s' }}
        >
          <ChessPiece type="q" color="b" size="xl" />
        </div>

        <AuthForm
          mode={mode}
          onToggle={() => setMode(mode === 'login' ? 'register' : 'login')}
          onSuccess={() => onNavigate('home')}
        />
      </div>
    </div>
  );
}
