import { useState, type FormEvent } from 'react';
import { Mail, Lock, User, ArrowRight, Loader2, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ChessPiece } from './ChessPiece';

interface AuthFormProps {
  mode: 'login' | 'register';
  onToggle: () => void;
  onSuccess: () => void;
}

export function AuthForm({ mode, onToggle, onSuccess }: AuthFormProps) {
  const { login, register } = useAuth();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const isLogin = mode === 'login';

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!isLogin) {
      if (password !== confirmPassword) {
        setError('Passwords do not match');
        return;
      }
      if (password.length < 8) {
        setError('Password must be at least 8 characters');
        return;
      }
    }

    setLoading(true);
    try {
      if (isLogin) {
        await login(email.trim(), password);
      } else {
        await register(username.trim(), email.trim(), password);
      }
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : isLogin ? 'Login failed' : 'Registration failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="glass-card rounded-3xl p-8 sm:p-10 animate-scale-in">
        <div className="flex flex-col items-center mb-8">
          <div className="relative mb-4">
            <div className="absolute -inset-3 bg-accent-500/20 blur-xl rounded-full animate-glow-pulse" />
            <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-accent-400 to-accent-500 flex items-center justify-center shadow-lg">
              <ChessPiece type="k" color="w" size="lg" />
            </div>
          </div>
          <h1 className="font-serif text-3xl font-semibold text-ink-50">
            {isLogin ? 'Welcome back' : 'Join AI Chess'}
          </h1>
          <p className="text-ink-400 mt-2 text-sm text-center">
            {isLogin ? 'Sign in to continue your journey' : 'Create an account to start playing'}
          </p>
        </div>

        {error && (
          <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-crimson-500/10 border border-crimson-500/30 text-crimson-400 text-sm mb-5 animate-fade-in" role="alert">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
          {!isLogin && (
            <div>
              <label htmlFor="username" className="block text-xs uppercase tracking-wider text-ink-400 mb-2">
                Username
              </label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-500" />
                <input
                  id="username"
                  type="text"
                  required
                  minLength={3}
                  maxLength={20}
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Your handle"
                  className="w-full glass rounded-xl pl-11 pr-4 py-3.5 text-sm text-ink-100 placeholder:text-ink-500 focus:outline-none focus:border-accent-400/60 transition-colors"
                />
              </div>
            </div>
          )}

          <div>
            <label htmlFor="email" className="block text-xs uppercase tracking-wider text-ink-400 mb-2">
              Email
            </label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-500" />
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full glass rounded-xl pl-11 pr-4 py-3.5 text-sm text-ink-100 placeholder:text-ink-500 focus:outline-none focus:border-accent-400/60 transition-colors"
              />
            </div>
          </div>

          <div>
            <label htmlFor="password" className="block text-xs uppercase tracking-wider text-ink-400 mb-2">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-500" />
              <input
                id="password"
                type="password"
                required
                minLength={isLogin ? undefined : 8}
                autoComplete={isLogin ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isLogin ? 'Your password' : 'At least 8 characters'}
                className="w-full glass rounded-xl pl-11 pr-4 py-3.5 text-sm text-ink-100 placeholder:text-ink-500 focus:outline-none focus:border-accent-400/60 transition-colors"
              />
            </div>
            {!isLogin && (
              <p className="text-xs text-ink-500 mt-2">
                At least 8 characters, 1 uppercase, 1 lowercase, 1 number
              </p>
            )}
          </div>

          {!isLogin && (
            <div>
              <label htmlFor="confirmPassword" className="block text-xs uppercase tracking-wider text-ink-400 mb-2">
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-500" />
                <input
                  id="confirmPassword"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Type it again"
                  className="w-full glass rounded-xl pl-11 pr-4 py-3.5 text-sm text-ink-100 placeholder:text-ink-500 focus:outline-none focus:border-accent-400/60 transition-colors"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-gold w-full py-3.5 inline-flex items-center justify-center gap-2 group disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Please wait...
              </>
            ) : (
              <>
                {isLogin ? 'Sign In' : 'Create Account'}
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </>
            )}
          </button>
        </form>

        <div className="text-center mt-6 text-sm text-ink-400">
          {isLogin ? "Don't have an account? " : 'Already have an account? '}
          <button onClick={onToggle} className="text-accent-400 hover:text-accent-300 font-medium transition-colors">
            {isLogin ? 'Sign up' : 'Sign in'}
          </button>
        </div>
      </div>
    </div>
  );
}
