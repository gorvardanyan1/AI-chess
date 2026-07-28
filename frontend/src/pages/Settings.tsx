import { useState, useEffect, FormEvent } from 'react';
import { apiService } from '../services/api.service';
import { Save, Loader2, Check } from 'lucide-react';
import type { SiteSettings } from '../types/admin.types';

export function Settings() {
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    void loadSettings();
  }, []);

  async function loadSettings() {
    try {
      const response = await apiService.getSettings();
      if (response.success && response.data) {
        setSettings(response.data);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load settings');
    } finally {
      setIsLoading(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!settings) return;

    setError('');
    setSuccess('');
    setIsSaving(true);

    try {
      const response = await apiService.updateSettings(settings);
      if (response.success) {
        setSuccess('Settings saved successfully');
        setTimeout(() => setSuccess(''), 3000);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save settings');
    } finally {
      setIsSaving(false);
    }
  }

  function updateSettings(updates: Partial<SiteSettings>) {
    if (!settings) return;
    setSettings({ ...settings, ...updates });
  }

  if (isLoading) {
    return (
      <div className="flex items-center gap-3 text-ink-300 py-20 justify-center">
        <Loader2 className="w-5 h-5 animate-spin text-accent-400" />
        Loading settings...
      </div>
    );
  }

  if (!settings) {
    return <div className="text-crimson-400 py-20 text-center">Failed to load settings</div>;
  }

  return (
    <div>
      <header className="mb-8 animate-fade-up">
        <p className="text-xs uppercase tracking-[0.3em] text-accent-400 mb-2">Configure</p>
        <h1 className="font-serif text-4xl font-semibold text-ink-50">Site Settings</h1>
        <p className="text-ink-400 mt-1">Configure platform behavior and limits</p>
      </header>

      {error && (
        <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-crimson-500/10 border border-crimson-500/30 text-crimson-400 text-sm mb-6">
          <span>{error}</span>
          <button onClick={() => setError('')} className="text-crimson-300 hover:text-crimson-100 text-xs underline">
            Dismiss
          </button>
        </div>
      )}
      {success && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-sage-500/10 border border-sage-500/30 text-sage-400 text-sm mb-6 animate-fade-in">
          <Check className="w-4 h-4" />
          {success}
        </div>
      )}

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6">
        <SettingsSection title="General">
          <Field label="Site Name">
            <input
              type="text"
              required
              value={settings.siteName}
              onChange={(e) => updateSettings({ siteName: e.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Site Description">
            <textarea
              rows={3}
              value={settings.siteDescription}
              onChange={(e) => updateSettings({ siteDescription: e.target.value })}
              className={inputClass}
            />
          </Field>
        </SettingsSection>

        <SettingsSection title="Access Control">
          <Toggle
            label="Maintenance Mode"
            desc="Restrict access to administrators only"
            value={settings.maintenanceMode}
            onChange={(v) => updateSettings({ maintenanceMode: v })}
          />
          <Toggle
            label="Allow Registration"
            desc="Enable new user sign-ups"
            value={settings.allowRegistration}
            onChange={(v) => updateSettings({ allowRegistration: v })}
          />
          <Toggle
            label="Require Email Verification"
            desc="Users must verify email before playing"
            value={settings.requireEmailVerification}
            onChange={(v) => updateSettings({ requireEmailVerification: v })}
          />
        </SettingsSection>

        <SettingsSection title="Game Limits">
          <Field label="Max Concurrent Games" hint="Maximum games a user can play simultaneously">
            <input
              type="number"
              min={1}
              max={20}
              required
              value={settings.maxConcurrentGames}
              onChange={(e) => updateSettings({ maxConcurrentGames: parseInt(e.target.value, 10) })}
              className={inputClass}
            />
          </Field>
        </SettingsSection>

        <SettingsSection title="Default Time Control">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Initial Time (seconds)">
              <input
                type="number"
                min={60}
                max={7200}
                step={60}
                required
                value={settings.defaultTimeControl.initial}
                onChange={(e) =>
                  updateSettings({
                    defaultTimeControl: { ...settings.defaultTimeControl, initial: parseInt(e.target.value, 10) },
                  })
                }
                className={inputClass}
              />
            </Field>
            <Field label="Increment (seconds)">
              <input
                type="number"
                min={0}
                max={60}
                required
                value={settings.defaultTimeControl.increment}
                onChange={(e) =>
                  updateSettings({
                    defaultTimeControl: { ...settings.defaultTimeControl, increment: parseInt(e.target.value, 10) },
                  })
                }
                className={inputClass}
              />
            </Field>
          </div>
        </SettingsSection>

        <SettingsSection title="AI Difficulty Range">
          <div className="grid grid-cols-3 gap-4">
            <Field label="Minimum">
              <input
                type="number"
                min={1}
                max={10}
                required
                value={settings.aiDifficulty.min}
                onChange={(e) =>
                  updateSettings({ aiDifficulty: { ...settings.aiDifficulty, min: parseInt(e.target.value, 10) } })
                }
                className={inputClass}
              />
            </Field>
            <Field label="Maximum">
              <input
                type="number"
                min={1}
                max={10}
                required
                value={settings.aiDifficulty.max}
                onChange={(e) =>
                  updateSettings({ aiDifficulty: { ...settings.aiDifficulty, max: parseInt(e.target.value, 10) } })
                }
                className={inputClass}
              />
            </Field>
            <Field label="Default">
              <input
                type="number"
                min={1}
                max={10}
                required
                value={settings.aiDifficulty.default}
                onChange={(e) =>
                  updateSettings({
                    aiDifficulty: { ...settings.aiDifficulty, default: parseInt(e.target.value, 10) },
                  })
                }
                className={inputClass}
              />
            </Field>
          </div>
        </SettingsSection>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSaving}
            className="btn-gold px-7 py-3 inline-flex items-center gap-2 text-sm disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {isSaving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>
    </div>
  );
}

const inputClass =
  'w-full glass rounded-xl px-4 py-3 text-sm text-ink-100 placeholder:text-ink-500 focus:outline-none focus:border-accent-400/60 transition-colors';

function SettingsSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="glass-card rounded-2xl p-6 sm:p-7 animate-fade-up">
      <h2 className="font-serif text-xl font-semibold text-ink-50 mb-5">{title}</h2>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs uppercase tracking-wider text-ink-400 mb-2">{label}</label>
      {children}
      {hint && <p className="text-xs text-ink-500 mt-1.5">{hint}</p>}
    </div>
  );
}

function Toggle({
  label,
  desc,
  value,
  onChange,
}: {
  label: string;
  desc: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!value)}
      className="w-full flex items-center justify-between py-1 text-left"
    >
      <div>
        <div className="text-sm font-medium text-ink-100">{label}</div>
        <div className="text-xs text-ink-400">{desc}</div>
      </div>
      <div
        className={`relative w-11 h-6 rounded-full transition-colors duration-300 shrink-0 ${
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
