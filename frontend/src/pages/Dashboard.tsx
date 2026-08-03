import { useState, useEffect } from 'react';
import { apiService } from '../services/api.service';
import { Users, TrendingUp, Activity, CheckCircle, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { DashboardStats } from '../types/admin.types';

export function Dashboard() {
  const { t } = useTranslation();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    void loadStats();
  }, []);

  async function loadStats() {
    try {
      const data = await apiService.getDashboardStats();
      setStats(data);
    } catch (error) {
      console.error('Failed to load stats:', error);
    } finally {
      setIsLoading(false);
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center gap-3 text-ink-300 py-20 justify-center">
        <Loader2 className="w-5 h-5 animate-spin text-accent-400" />
        {t('admin.loadingDashboard')}
      </div>
    );
  }

  const statCards = [
    { icon: Users, label: t('admin.totalUsers'), value: stats?.totalUsers ?? 0 },
    { icon: Activity, label: t('admin.activeUsers'), value: stats?.activeUsers ?? 0 },
    { icon: CheckCircle, label: t('admin.totalGames'), value: stats?.totalGames ?? 0 },
    { icon: TrendingUp, label: t('admin.avgRating'), value: stats?.avgRating ?? 0 },
  ];

  return (
    <div>
      <header className="mb-10 animate-fade-up">
        <p className="text-xs uppercase tracking-[0.3em] text-accent-400 mb-2">{t('admin.overview')}</p>
        <h1 className="font-serif text-4xl font-semibold text-ink-50">{t('admin.dashboard')}</h1>
        <p className="text-ink-400 mt-1">{t('admin.dashboardSubtitle')}</p>
      </header>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        {statCards.map((s, i) => (
          <div
            key={s.label}
            className="glass-card rounded-2xl p-5 flex items-center gap-4 hover:-translate-y-1 transition-transform duration-300 animate-fade-up"
            style={{ animationDelay: `${0.05 * i}s` }}
          >
            <div className="w-11 h-11 rounded-xl bg-accent-500/15 flex items-center justify-center shrink-0">
              <s.icon className="w-5 h-5 text-accent-400" />
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-ink-400 font-semibold">{s.label}</p>
              <p className="font-mono text-2xl font-bold text-ink-50 mt-0.5">{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <section className="glass-card rounded-2xl p-6 animate-fade-up" style={{ animationDelay: '0.2s' }}>
          <h2 className="font-serif text-xl font-semibold text-ink-50 mb-4 pb-3 border-b border-ink-800/60">
            {t('admin.recentActivity')}
          </h2>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-ink-300 text-sm">{t('admin.newUsersToday')}</span>
              <span className="font-mono font-semibold text-ink-100">{stats?.newUsersToday ?? 0}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-ink-300 text-sm">{t('admin.activeGames')}</span>
              <span className="font-mono font-semibold text-ink-100">{stats?.activeGames ?? 0}</span>
            </div>
          </div>
        </section>

        <section className="glass-card rounded-2xl p-6 animate-fade-up" style={{ animationDelay: '0.25s' }}>
          <h2 className="font-serif text-xl font-semibold text-ink-50 mb-4 pb-3 border-b border-ink-800/60">
            {t('admin.systemStatus')}
          </h2>
          <div className="space-y-3">
            {[
              { key: 'database', label: t('admin.database') },
              { key: 'api', label: t('admin.api') },
              { key: 'websocket', label: t('admin.websocket') },
            ].map((item) => (
              <div key={item.key} className="flex items-center gap-3">
                <span className="w-2.5 h-2.5 rounded-full bg-sage-500 shadow-[0_0_0_3px_rgba(90,132,89,0.25)]" />
                <span className="text-ink-300 text-sm">{item.label}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
