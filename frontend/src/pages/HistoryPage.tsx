import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, Bot, Users, Crown, Minus, X as XIcon, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AnimatedBackground } from '../components/AnimatedBackground';
import { apiService } from '../services/api.service';
import { useAuth } from '../context/AuthContext';
import type { TFunction } from 'i18next';
import type { Game, PlayerColor } from '../types/game.types';
import { translateResultReason } from '../i18n/resultReason';

type Outcome = 'win' | 'loss' | 'draw' | 'ongoing';

function outcomeFor(game: Game, myColor: PlayerColor | null): Outcome {
  if (game.status !== 'completed') return 'ongoing';
  if (game.result === 'draw') return 'draw';
  if (!myColor) return 'ongoing';
  return game.result === myColor ? 'win' : 'loss';
}

const OUTCOME_STYLES: Record<Outcome, string> = {
  win: 'text-sage-400 border-sage-500/50 bg-sage-500/10',
  loss: 'text-crimson-400 border-crimson-500/50 bg-crimson-500/10',
  draw: 'text-ink-300 border-ink-600 bg-ink-800/40',
  ongoing: 'text-accent-300 border-accent-400/50 bg-accent-500/10',
};

const OUTCOME_LABEL_KEY: Record<Outcome, string> = {
  win: 'history.outcomeWin',
  loss: 'history.outcomeLoss',
  draw: 'history.outcomeDraw',
  ongoing: 'history.outcomeOngoing',
};

function opponentLabel(game: Game, myColor: PlayerColor | null, t: TFunction): string {
  const level = game.aiDifficulty ?? '?';
  if (myColor === 'white') {
    return game.isBlackAI ? t('history.aiOpponent', { level }) : t('history.humanOpponent');
  }
  if (myColor === 'black') {
    return game.isWhiteAI ? t('history.aiOpponent', { level }) : t('history.humanOpponent');
  }
  return t('common.unknown');
}

function formatDate(iso: string, locale: string | undefined): string {
  return new Date(iso).toLocaleDateString(locale, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function HistoryPage() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [games, setGames] = useState<Game[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    void loadGames();
  }, []);

  async function loadGames() {
    setIsLoading(true);
    setError('');
    try {
      const response = await apiService.getMyGames();
      if (response.success && response.data) {
        setGames(response.data);
      } else {
        setError(response.message || t('history.failedToLoad'));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('history.failedToLoad'));
    } finally {
      setIsLoading(false);
    }
  }

  const myColorFor = (game: Game): PlayerColor | null =>
    game.whitePlayerId === user?.id ? 'white' : game.blackPlayerId === user?.id ? 'black' : null;

  const completed = games.filter((g) => g.status === 'completed');
  const wins = completed.filter((g) => outcomeFor(g, myColorFor(g)) === 'win').length;
  const losses = completed.filter((g) => outcomeFor(g, myColorFor(g)) === 'loss').length;
  const draws = completed.filter((g) => outcomeFor(g, myColorFor(g)) === 'draw').length;

  return (
    <div className="relative min-h-screen pt-24 pb-20 px-5 sm:px-8">
      <AnimatedBackground />
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-10">
          <p className="text-xs uppercase tracking-[0.3em] text-accent-400 mb-3 animate-fade-up">{t('history.yourRecord')}</p>
          <h1 className="font-serif text-5xl sm:text-6xl font-semibold text-ink-50 animate-fade-up" style={{ animationDelay: '0.1s' }}>
            {t('history.title')}
          </h1>
          <p className="mt-4 text-ink-300 max-w-xl mx-auto animate-fade-up" style={{ animationDelay: '0.2s' }}>
            {t('history.subtitle')}
          </p>
        </div>

        {!isLoading && games.length > 0 && (
          <div className="grid grid-cols-3 gap-4 max-w-md mx-auto mb-10 animate-fade-up" style={{ animationDelay: '0.25s' }}>
            <div className="glass-card rounded-2xl p-4 text-center">
              <div className="font-serif text-2xl font-semibold text-sage-400">{wins}</div>
              <div className="text-[11px] uppercase tracking-wider text-ink-400 mt-1">{t('history.wins')}</div>
            </div>
            <div className="glass-card rounded-2xl p-4 text-center">
              <div className="font-serif text-2xl font-semibold text-crimson-400">{losses}</div>
              <div className="text-[11px] uppercase tracking-wider text-ink-400 mt-1">{t('history.losses')}</div>
            </div>
            <div className="glass-card rounded-2xl p-4 text-center">
              <div className="font-serif text-2xl font-semibold text-ink-300">{draws}</div>
              <div className="text-[11px] uppercase tracking-wider text-ink-400 mt-1">{t('history.draws')}</div>
            </div>
          </div>
        )}

        {error && (
          <div className="max-w-xl mx-auto mb-8 px-4 py-3 rounded-xl bg-crimson-500/10 border border-crimson-500/30 text-crimson-400 text-sm text-center animate-fade-in">
            {error}
          </div>
        )}

        {isLoading ? (
          <div className="flex items-center gap-3 text-ink-300 py-20 justify-center">
            <Loader2 className="w-5 h-5 animate-spin text-accent-400" />
            {t('history.loading')}
          </div>
        ) : games.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-ink-400 mb-6">{t('history.empty')}</p>
            <button onClick={() => void navigate('/play')} className="btn-gold px-6 py-3 text-sm">
              {t('history.playFirst')}
            </button>
          </div>
        ) : (
          <div className="glass-card rounded-2xl overflow-hidden animate-fade-up" style={{ animationDelay: '0.3s' }}>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-ink-800/60 text-left">
                    {[
                      { key: 'opponent', label: t('history.colOpponent') },
                      { key: 'result', label: t('history.colResult') },
                      { key: 'timeControl', label: t('history.colTimeControl') },
                      { key: 'moves', label: t('history.colMoves') },
                      { key: 'date', label: t('history.colDate') },
                      { key: 'chevron', label: '' },
                    ].map((h) => (
                      <th key={h.key} className="px-5 py-3.5 text-[11px] uppercase tracking-wider font-semibold text-ink-400">
                        {h.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {games.map((game) => {
                    const myColor = myColorFor(game);
                    const outcome = outcomeFor(game, myColor);
                    const vsAI = game.isWhiteAI || game.isBlackAI;
                    return (
                      <tr
                        key={game.id}
                        onClick={() => void navigate(`/play/${game.id}`)}
                        className="border-b border-ink-800/40 last:border-0 hover:bg-ink-800/30 transition-colors cursor-pointer"
                      >
                        <td className="px-5 py-4 text-ink-100">
                          <span className="inline-flex items-center gap-2">
                            {vsAI ? <Bot className="w-4 h-4 text-ink-400" /> : <Users className="w-4 h-4 text-ink-400" />}
                            {opponentLabel(game, myColor, t)}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${OUTCOME_STYLES[outcome]}`}
                          >
                            {outcome === 'win' && <Crown className="w-3 h-3" />}
                            {outcome === 'loss' && <XIcon className="w-3 h-3" />}
                            {outcome === 'draw' && <Minus className="w-3 h-3" />}
                            {t(OUTCOME_LABEL_KEY[outcome])}
                          </span>
                          {game.status === 'completed' && game.resultReason && (
                            <span className="ml-2 text-xs text-ink-500 capitalize">
                              {translateResultReason(t, game.resultReason)}
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4 text-ink-300">
                          {game.timeControl ? `${game.timeControl.initial / 60}+${game.timeControl.increment}` : t('common.unlimited')}
                        </td>
                        <td className="px-5 py-4 text-ink-300">{game.moves.length}</td>
                        <td className="px-5 py-4 text-ink-400">{formatDate(game.createdAt, i18n.resolvedLanguage)}</td>
                        <td className="px-5 py-4 text-right">
                          <ChevronRight className="w-4 h-4 text-ink-500 inline-block" />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
