import { Navigate } from 'react-router-dom';
import { Loader2, ShieldAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { AnimatedBackground } from './AnimatedBackground';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAdmin?: boolean;
}

export function ProtectedRoute({ children, requireAdmin = false }: ProtectedRouteProps) {
  const { t } = useTranslation();
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="relative min-h-screen flex items-center justify-center bg-ink-950 text-ink-200">
        <AnimatedBackground />
        <div className="flex items-center gap-3">
          <Loader2 className="w-5 h-5 animate-spin text-accent-400" />
          {t('common.loading')}
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (requireAdmin && user?.role !== 'admin') {
    return (
      <div className="relative min-h-screen flex flex-col items-center justify-center gap-3 bg-ink-950 text-ink-200 px-5 text-center">
        <AnimatedBackground />
        <ShieldAlert className="w-10 h-10 text-crimson-400" />
        <h1 className="font-serif text-3xl font-semibold text-ink-50">{t('auth.accessDenied')}</h1>
        <p className="text-ink-400">{t('auth.adminRequired')}</p>
      </div>
    );
  }

  return <>{children}</>;
}
