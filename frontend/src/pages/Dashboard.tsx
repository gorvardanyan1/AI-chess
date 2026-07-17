import { useState, useEffect } from 'react';
import { apiService } from '../services/api.service';
import { Users, TrendingUp, Activity, CheckCircle } from 'lucide-react';
import type { DashboardStats } from '../types/admin.types';
import styles from './Dashboard.module.css';

export function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadStats();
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
      <div className={styles.container}>
        <div className={styles.loading}>Loading dashboard...</div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <h1>Dashboard</h1>
        <p>Platform overview and activity</p>
      </header>

      <div className={styles.stats}>
        <div className={styles.statCard}>
          <div className={styles.statIcon} style={{ background: 'rgba(197, 165, 114, 0.1)' }}>
            <Users size={24} color="#C5A572" />
          </div>
          <div className={styles.statContent}>
            <span className={styles.statLabel}>Total Users</span>
            <span className={styles.statValue}>{stats?.totalUsers || 0}</span>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon} style={{ background: 'rgba(45, 95, 63, 0.1)' }}>
            <Activity size={24} color="#2D5F3F" />
          </div>
          <div className={styles.statContent}>
            <span className={styles.statLabel}>Active Users</span>
            <span className={styles.statValue}>{stats?.activeUsers || 0}</span>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon} style={{ background: 'rgba(197, 165, 114, 0.1)' }}>
            <CheckCircle size={24} color="#C5A572" />
          </div>
          <div className={styles.statContent}>
            <span className={styles.statLabel}>Total Games</span>
            <span className={styles.statValue}>{stats?.totalGames || 0}</span>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon} style={{ background: 'rgba(45, 95, 63, 0.1)' }}>
            <TrendingUp size={24} color="#2D5F3F" />
          </div>
          <div className={styles.statContent}>
            <span className={styles.statLabel}>Avg Rating</span>
            <span className={styles.statValue}>{stats?.avgRating || 0}</span>
          </div>
        </div>
      </div>

      <div className={styles.sections}>
        <section className={styles.section}>
          <h2>Recent Activity</h2>
          <div className={styles.activity}>
            <div className={styles.activityItem}>
              <span className={styles.activityLabel}>New users today</span>
              <span className={styles.activityValue}>{stats?.newUsersToday || 0}</span>
            </div>
            <div className={styles.activityItem}>
              <span className={styles.activityLabel}>Active games</span>
              <span className={styles.activityValue}>{stats?.activeGames || 0}</span>
            </div>
          </div>
        </section>

        <section className={styles.section}>
          <h2>System Status</h2>
          <div className={styles.status}>
            <div className={styles.statusItem}>
              <div className={styles.statusIndicator} data-status="healthy"></div>
              <span>Database</span>
            </div>
            <div className={styles.statusItem}>
              <div className={styles.statusIndicator} data-status="healthy"></div>
              <span>API</span>
            </div>
            <div className={styles.statusItem}>
              <div className={styles.statusIndicator} data-status="healthy"></div>
              <span>WebSocket</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
