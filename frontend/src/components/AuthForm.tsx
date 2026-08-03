import { useState, type FormEvent } from 'react';
import { Mail, Lock, User, ArrowRight, Loader2, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { ChessPiece } from './ChessPiece';

interface AuthFormProps {
  mode: 'login' | 'register';
  onToggle: () => void;
  onSuccess: () => void;
}

export function AuthForm({ mode, onToggle, onSuccess }: AuthFormProps) {
  const { t } = useTranslation();
  const { login, register } = useAuth();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const isLogin = mode === 'login';

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!isLogin) {
      if (password !== confirmPassword) {
        setError(t('auth.passwordsDoNotMatch'));
        return;
      }
      if (password.length < 8) {
        setError(t('auth.passwordTooShort'));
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
      setError(err instanceof Error ? err.message : isLogin ? t('auth.loginFailed') : t('auth.registrationFailed'));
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
            {isLogin ? t('auth.welcomeBack') : t('auth.joinTitle')}
          </h1>
          <p className="text-ink-400 mt-2 text-sm text-center">
            {isLogin ? t('auth.signInSubtitle') : t('auth.registerSubtitle')}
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
                {t('auth.username')}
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
                  placeholder={t('auth.usernamePlaceholder')}
                  className="w-full glass rounded-xl pl-11 pr-4 py-3.5 text-sm text-ink-100 placeholder:text-ink-500 focus:outline-none focus:border-accent-400/60 transition-colors"
                />
              </div>
            </div>
          )}

          <div>
            <label htmlFor="email" className="block text-xs uppercase tracking-wider text-ink-400 mb-2">
              {t('auth.email')}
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
                placeholder={t('auth.emailPlaceholder')}
                className="w-full glass rounded-xl pl-11 pr-4 py-3.5 text-sm text-ink-100 placeholder:text-ink-500 focus:outline-none focus:border-accent-400/60 transition-colors"
              />
            </div>
          </div>

          <div>
            <label htmlFor="password" className="block text-xs uppercase tracking-wider text-ink-400 mb-2">
              {t('auth.password')}
            </label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-500" />
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={isLogin ? undefined : 8}
                autoComplete={isLogin ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isLogin ? t('auth.passwordPlaceholder') : t('auth.passwordPlaceholderNew')}
                className="w-full glass rounded-xl pl-11 pr-12 py-3.5 text-sm text-ink-100 placeholder:text-ink-500 focus:outline-none focus:border-accent-400/60 transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                aria-pressed={showPassword}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-ink-500 hover:text-ink-300 focus:outline-none focus:text-accent-400 transition-colors"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {!isLogin && (
              <p className="text-xs text-ink-500 mt-2">
                {t('auth.passwordHint')}
              </p>
            )}
          </div>

          {!isLogin && (
            <div>
              <label htmlFor="confirmPassword" className="block text-xs uppercase tracking-wider text-ink-400 mb-2">
                {t('auth.confirmPassword')}
              </label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-500" />
                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder={t('auth.confirmPasswordPlaceholder')}
                  className="w-full glass rounded-xl pl-11 pr-12 py-3.5 text-sm text-ink-100 placeholder:text-ink-500 focus:outline-none focus:border-accent-400/60 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((v) => !v)}
                  aria-label={showConfirmPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                  aria-pressed={showConfirmPassword}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-ink-500 hover:text-ink-300 focus:outline-none focus:text-accent-400 transition-colors"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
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
                {t('common.pleaseWait')}
              </>
            ) : (
              <>
                {isLogin ? t('auth.signIn') : t('auth.createAccount')}
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </>
            )}
          </button>
        </form>

        <div className="text-center mt-6 text-sm text-ink-400">
          {isLogin ? t('auth.noAccount') : t('auth.haveAccount')}
          <button onClick={onToggle} className="text-accent-400 hover:text-accent-300 font-medium transition-colors">
            {isLogin ? t('auth.signUpLink') : t('auth.signInLink')}
          </button>
        </div>
      </div>
    </div>
  );
}
