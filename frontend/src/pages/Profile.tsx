import { useState } from 'react';
import { Loader2, Lock, Eye, EyeOff, Check, ShieldCheck, User as UserIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AnimatedBackground } from '../components/AnimatedBackground';
import { apiService } from '../services/api.service';
import { useAuth } from '../context/AuthContext';

/** Mirrors PasswordService.validate on the backend so the user gets the rules
 * up front instead of a round-trip rejection. The server remains authoritative. */
const RULES = [
  { key: 'length', test: (p: string) => p.length >= 8 },
  { key: 'uppercase', test: (p: string) => /[A-Z]/.test(p) },
  { key: 'lowercase', test: (p: string) => /[a-z]/.test(p) },
  { key: 'number', test: (p: string) => /[0-9]/.test(p) },
] as const;

function PasswordInput({
  id,
  label,
  value,
  onChange,
  autoComplete,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
}) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);

  return (
    <div>
      <label htmlFor={id} className="block text-xs uppercase tracking-wider text-ink-400 mb-2">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          required
          autoComplete={autoComplete}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full glass rounded-xl px-4 py-3 pr-12 text-sm text-ink-100 focus:outline-none focus:border-accent-400/60 transition-colors"
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? t('profile.hidePassword') : t('profile.showPassword')}
          className="absolute inset-y-0 right-0 px-4 flex items-center text-ink-400 hover:text-ink-200 transition-colors"
        >
          {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}

export function Profile() {
  const { t } = useTranslation();
  const { user, setUser } = useAuth();

  const [username, setUsername] = useState(user?.username ?? '');
  const [isSavingUsername, setIsSavingUsername] = useState(false);
  const [usernameError, setUsernameError] = useState('');
  const [usernameSuccess, setUsernameSuccess] = useState('');

  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const meetsRules = RULES.every((rule) => rule.test(newPassword));
  const passwordsMatch = newPassword !== '' && newPassword === confirmPassword;
  const canSubmit = oldPassword !== '' && meetsRules && passwordsMatch && !isSaving;

  const trimmedUsername = username.trim();
  const usernameValid = trimmedUsername.length >= 3 && trimmedUsername.length <= 20;
  const usernameChanged = trimmedUsername !== user?.username;
  const canSaveUsername = usernameValid && usernameChanged && !isSavingUsername;

  async function handleUsernameSubmit(e: React.FormEvent) {
    e.preventDefault();
    setUsernameError('');
    setUsernameSuccess('');
    setIsSavingUsername(true);

    try {
      const response = await apiService.updateProfile({ username: trimmedUsername });
      if (response.success && response.data) {
        setUser(response.data);
        setUsername(response.data.username);
        setUsernameSuccess(t('profile.usernameChanged'));
      } else {
        setUsernameError(response.message || t('profile.usernameFailed'));
      }
    } catch (err) {
      setUsernameError(err instanceof Error ? err.message : t('profile.usernameFailed'));
    } finally {
      setIsSavingUsername(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (newPassword !== confirmPassword) {
      setError(t('profile.passwordsDoNotMatch'));
      return;
    }

    setIsSaving(true);
    try {
      const response = await apiService.changePassword(oldPassword, newPassword);
      if (response.success) {
        setSuccess(t('profile.passwordChanged'));
        setOldPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        setError(response.message || t('profile.changeFailed'));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('profile.changeFailed'));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="relative min-h-screen pt-24 pb-20 px-5 sm:px-8">
      <AnimatedBackground />
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-10">
          <p className="text-xs uppercase tracking-[0.3em] text-accent-400 mb-3 animate-fade-up">
            {t('profile.eyebrow')}
          </p>
          <h1
            className="font-serif text-5xl sm:text-6xl font-semibold text-ink-50 animate-fade-up"
            style={{ animationDelay: '0.1s' }}
          >
            {t('profile.title')}
          </h1>
          <p
            className="mt-4 text-ink-300 max-w-xl mx-auto animate-fade-up"
            style={{ animationDelay: '0.2s' }}
          >
            {t('profile.subtitle')}
          </p>
        </div>

        {user && (
          <div
            className="glass-card rounded-2xl p-6 sm:p-8 mb-6 animate-fade-up"
            style={{ animationDelay: '0.25s' }}
          >
            <div className="flex items-center gap-2.5 mb-6">
              <UserIcon className="w-4 h-4 text-accent-400" />
              <h2 className="font-serif text-xl font-semibold text-ink-50">
                {t('profile.details')}
              </h2>
            </div>

            {usernameError && (
              <div className="mb-6 px-4 py-3 rounded-xl bg-crimson-500/10 border border-crimson-500/30 text-crimson-400 text-sm animate-fade-in">
                {usernameError}
              </div>
            )}

            {usernameSuccess && (
              <div className="mb-6 px-4 py-3 rounded-xl bg-sage-500/10 border border-sage-500/30 text-sage-400 text-sm inline-flex items-center gap-2 w-full animate-fade-in">
                <Check className="w-4 h-4 shrink-0" />
                {usernameSuccess}
              </div>
            )}

            <form onSubmit={(e) => void handleUsernameSubmit(e)} className="space-y-5">
              <div>
                <label
                  htmlFor="username"
                  className="block text-xs uppercase tracking-wider text-ink-400 mb-2"
                >
                  {t('profile.username')}
                </label>
                <input
                  id="username"
                  type="text"
                  required
                  minLength={3}
                  maxLength={20}
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full glass rounded-xl px-4 py-3 text-sm text-ink-100 focus:outline-none focus:border-accent-400/60 transition-colors"
                />
                <p className="mt-2 text-xs text-ink-500">{t('profile.usernameHint')}</p>
              </div>

              <div>
                <div className="block text-xs uppercase tracking-wider text-ink-400 mb-2">
                  {t('profile.email')}
                </div>
                <div className="w-full glass rounded-xl px-4 py-3 text-sm text-ink-400 break-all">
                  {user.email}
                </div>
              </div>

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={!canSaveUsername}
                  className="btn-gold w-full py-3 text-sm inline-flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {isSavingUsername && <Loader2 className="w-4 h-4 animate-spin" />}
                  {isSavingUsername ? t('profile.saving') : t('profile.saveDetails')}
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="glass-card rounded-2xl p-6 sm:p-8 animate-fade-up" style={{ animationDelay: '0.3s' }}>
          <div className="flex items-center gap-2.5 mb-6">
            <Lock className="w-4 h-4 text-accent-400" />
            <h2 className="font-serif text-xl font-semibold text-ink-50">
              {t('profile.changePassword')}
            </h2>
          </div>

          {error && (
            <div className="mb-6 px-4 py-3 rounded-xl bg-crimson-500/10 border border-crimson-500/30 text-crimson-400 text-sm animate-fade-in">
              {error}
            </div>
          )}

          {success && (
            <div className="mb-6 px-4 py-3 rounded-xl bg-sage-500/10 border border-sage-500/30 text-sage-400 text-sm inline-flex items-center gap-2 w-full animate-fade-in">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              {success}
            </div>
          )}

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
            <PasswordInput
              id="oldPassword"
              label={t('profile.currentPassword')}
              value={oldPassword}
              onChange={setOldPassword}
              autoComplete="current-password"
            />

            <PasswordInput
              id="newPassword"
              label={t('profile.newPassword')}
              value={newPassword}
              onChange={setNewPassword}
              autoComplete="new-password"
            />

            {newPassword !== '' && (
              <ul className="grid sm:grid-cols-2 gap-x-4 gap-y-1.5 animate-fade-in">
                {RULES.map((rule) => {
                  const passed = rule.test(newPassword);
                  return (
                    <li
                      key={rule.key}
                      className={`flex items-center gap-2 text-xs ${passed ? 'text-sage-400' : 'text-ink-400'}`}
                    >
                      <Check className={`w-3.5 h-3.5 shrink-0 ${passed ? 'opacity-100' : 'opacity-30'}`} />
                      {t(`profile.rule.${rule.key}`)}
                    </li>
                  );
                })}
              </ul>
            )}

            <PasswordInput
              id="confirmPassword"
              label={t('profile.confirmPassword')}
              value={confirmPassword}
              onChange={setConfirmPassword}
              autoComplete="new-password"
            />

            {confirmPassword !== '' && !passwordsMatch && (
              <p className="text-xs text-crimson-400 animate-fade-in">
                {t('profile.passwordsDoNotMatch')}
              </p>
            )}

            <div className="pt-2">
              <button
                type="submit"
                disabled={!canSubmit}
                className="btn-gold w-full py-3 text-sm inline-flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                {isSaving ? t('profile.saving') : t('profile.updatePassword')}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
