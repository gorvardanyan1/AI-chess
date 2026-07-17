import { useState, useEffect, FormEvent } from 'react';
import { apiService } from '../services/api.service';
import { Save } from 'lucide-react';
import type { SiteSettings } from '../types/admin.types';
import styles from './Settings.module.css';

export function Settings() {
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    loadSettings();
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
      <div className={styles.container}>
        <div className={styles.loading}>Loading settings...</div>
      </div>
    );
  }

  if (!settings) {
    return (
      <div className={styles.container}>
        <div className={styles.error}>Failed to load settings</div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div>
          <h1>Site Settings</h1>
          <p>Configure platform behavior and limits</p>
        </div>
      </header>

      {error && (
        <div className={styles.error}>
          {error}
          <button onClick={() => setError('')}>Dismiss</button>
        </div>
      )}

      {success && (
        <div className={styles.success}>
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit} className={styles.form}>
        <section className={styles.section}>
          <h2>General</h2>

          <div className={styles.field}>
            <label htmlFor="siteName">Site Name</label>
            <input
              id="siteName"
              type="text"
              value={settings.siteName}
              onChange={(e) => updateSettings({ siteName: e.target.value })}
              required
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="siteDescription">Site Description</label>
            <textarea
              id="siteDescription"
              value={settings.siteDescription}
              onChange={(e) => updateSettings({ siteDescription: e.target.value })}
              rows={3}
            />
          </div>
        </section>

        <section className={styles.section}>
          <h2>Access Control</h2>

          <div className={styles.checkboxField}>
            <input
              id="maintenanceMode"
              type="checkbox"
              checked={settings.maintenanceMode}
              onChange={(e) => updateSettings({ maintenanceMode: e.target.checked })}
            />
            <label htmlFor="maintenanceMode">
              <strong>Maintenance Mode</strong>
              <span>Restrict access to administrators only</span>
            </label>
          </div>

          <div className={styles.checkboxField}>
            <input
              id="allowRegistration"
              type="checkbox"
              checked={settings.allowRegistration}
              onChange={(e) => updateSettings({ allowRegistration: e.target.checked })}
            />
            <label htmlFor="allowRegistration">
              <strong>Allow Registration</strong>
              <span>Enable new user sign-ups</span>
            </label>
          </div>

          <div className={styles.checkboxField}>
            <input
              id="requireEmailVerification"
              type="checkbox"
              checked={settings.requireEmailVerification}
              onChange={(e) => updateSettings({ requireEmailVerification: e.target.checked })}
            />
            <label htmlFor="requireEmailVerification">
              <strong>Require Email Verification</strong>
              <span>Users must verify email before playing</span>
            </label>
          </div>
        </section>

        <section className={styles.section}>
          <h2>Game Limits</h2>

          <div className={styles.field}>
            <label htmlFor="maxConcurrentGames">Max Concurrent Games</label>
            <input
              id="maxConcurrentGames"
              type="number"
              min="1"
              max="20"
              value={settings.maxConcurrentGames}
              onChange={(e) => updateSettings({ maxConcurrentGames: parseInt(e.target.value) })}
              required
            />
            <small>Maximum games a user can play simultaneously</small>
          </div>
        </section>

        <section className={styles.section}>
          <h2>Default Time Control</h2>

          <div className={styles.fieldGroup}>
            <div className={styles.field}>
              <label htmlFor="timeInitial">Initial Time (seconds)</label>
              <input
                id="timeInitial"
                type="number"
                min="60"
                max="7200"
                step="60"
                value={settings.defaultTimeControl.initial}
                onChange={(e) => updateSettings({
                  defaultTimeControl: {
                    ...settings.defaultTimeControl,
                    initial: parseInt(e.target.value)
                  }
                })}
                required
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="timeIncrement">Increment (seconds)</label>
              <input
                id="timeIncrement"
                type="number"
                min="0"
                max="60"
                value={settings.defaultTimeControl.increment}
                onChange={(e) => updateSettings({
                  defaultTimeControl: {
                    ...settings.defaultTimeControl,
                    increment: parseInt(e.target.value)
                  }
                })}
                required
              />
            </div>
          </div>
        </section>

        <section className={styles.section}>
          <h2>AI Difficulty Range</h2>

          <div className={styles.fieldGroup}>
            <div className={styles.field}>
              <label htmlFor="aiMin">Minimum</label>
              <input
                id="aiMin"
                type="number"
                min="1"
                max="10"
                value={settings.aiDifficulty.min}
                onChange={(e) => updateSettings({
                  aiDifficulty: {
                    ...settings.aiDifficulty,
                    min: parseInt(e.target.value)
                  }
                })}
                required
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="aiMax">Maximum</label>
              <input
                id="aiMax"
                type="number"
                min="1"
                max="10"
                value={settings.aiDifficulty.max}
                onChange={(e) => updateSettings({
                  aiDifficulty: {
                    ...settings.aiDifficulty,
                    max: parseInt(e.target.value)
                  }
                })}
                required
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="aiDefault">Default</label>
              <input
                id="aiDefault"
                type="number"
                min="1"
                max="10"
                value={settings.aiDifficulty.default}
                onChange={(e) => updateSettings({
                  aiDifficulty: {
                    ...settings.aiDifficulty,
                    default: parseInt(e.target.value)
                  }
                })}
                required
              />
            </div>
          </div>
        </section>

        <div className={styles.actions}>
          <button type="submit" className={styles.saveBtn} disabled={isSaving}>
            <Save size={18} />
            {isSaving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>
    </div>
  );
}
