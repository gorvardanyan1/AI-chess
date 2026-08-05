import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Clock,
  Swords,
  Play as PlayIcon,
  Check,
  Loader2,
  Users,
  Bot,
  X,
  Flag,
  ArrowLeft,
  Link2,
  Copy,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ChessBoard } from '../components/chess/ChessBoard';
import { BoardViewToggle } from '../components/chess/BoardViewToggle';
import { GameClock } from '../components/chess/GameClock';
import { GameReviewPanel } from '../components/chess/GameReviewPanel';
import { ChessPiece } from '../components/ChessPiece';
import { AnimatedBackground } from '../components/AnimatedBackground';
import { apiService } from '../services/api.service';
import { useSocket } from '../hooks/useSocket';
import { useBoardView } from '../hooks/useBoardView';
import { useGameReview } from '../hooks/useGameReview';
import { useAuth } from '../context/AuthContext';
import type { Game, PlayerColor, TimeControl } from '../types/game.types';
import type { TFunction } from 'i18next';
import type { GameMoveEvent } from '../types/socket.types';
import { translateResultReason } from '../i18n/resultReason';

// three.js is a large dependency and only 3D players need it, so the whole 3D
// board is split into its own chunk and fetched the first time it is selected.
const ChessBoard3D = lazy(() =>
  import('../components/chess/ChessBoard3D').then((m) => ({ default: m.ChessBoard3D }))
);

type LobbyMode = 'menu' | 'findingMatch' | 'awaitingFriend';
type Side = 'white' | 'black' | 'random';

const TIME_CONTROLS: { id: string; labelKey: string; time: string; descKey: string; value: TimeControl }[] = [
  { id: 'bullet', labelKey: 'play.timeControls.bulletLabel', time: '1+0', descKey: 'play.timeControls.bulletDesc', value: { initial: 60, increment: 0 } },
  { id: 'blitz', labelKey: 'play.timeControls.blitzLabel', time: '5+0', descKey: 'play.timeControls.blitzDesc', value: { initial: 300, increment: 0 } },
  { id: 'rapid', labelKey: 'play.timeControls.rapidLabel', time: '10+5', descKey: 'play.timeControls.rapidDesc', value: { initial: 600, increment: 5 } },
  { id: 'classical', labelKey: 'play.timeControls.classicalLabel', time: '30+10', descKey: 'play.timeControls.classicalDesc', value: { initial: 1800, increment: 10 } },
];

const DIFFICULTIES = [
  { level: 2, labelKey: 'play.difficulties.beginner', elo: '~800' },
  { level: 4, labelKey: 'play.difficulties.casual', elo: '~1200' },
  { level: 6, labelKey: 'play.difficulties.advanced', elo: '~1600' },
  { level: 9, labelKey: 'play.difficulties.master', elo: '~2000' },
];

function resultLabel(game: Game, t: TFunction): string {
  if (game.status !== 'completed') return '';
  const reason = translateResultReason(t, game.resultReason);
  if (game.result === 'draw') return t('play.drawResult', { reason });
  const winner = game.result === 'white' ? t('play.white') : t('play.black');
  return t('play.winResult', { winner, reason });
}

export function Play() {
  const { t } = useTranslation();
  const { gameId, inviteId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isConnected, emit, on, off } = useSocket();
  const [boardView, setBoardView] = useBoardView();

  const [lobbyMode, setLobbyMode] = useState<LobbyMode>('menu');
  const [timeControlId, setTimeControlId] = useState('rapid');
  const [difficulty, setDifficulty] = useState(4);
  const [side, setSide] = useState<Side>('white');
  const [startingGame, setStartingGame] = useState(false);
  const [inviteLink, setInviteLink] = useState('');
  const [inviteCopied, setInviteCopied] = useState(false);
  const [joiningInvite, setJoiningInvite] = useState(!!inviteId);

  const [game, setGame] = useState<Game | null>(null);
  const [myColor, setMyColor] = useState<PlayerColor | null>(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(!!gameId);
  const [opponentLeft, setOpponentLeft] = useState(false);
  const [confirmingResign, setConfirmingResign] = useState(false);

  const gameRef = useRef<Game | null>(null);
  gameRef.current = game;

  // Reviews only exist for finished games the user actually played in, so the
  // hook stays idle until both are true.
  const canReview = game?.status === 'completed' && myColor !== null;
  const gameReview = useGameReview(game?.id, canReview);

  // `t` changes identity on every language switch. loadGame is memoised on
  // `user` alone, so it reads the translator through a ref instead — depending
  // on `t` directly would re-fetch the game from the server each time the user
  // changes language.
  const tRef = useRef(t);
  tRef.current = t;

  const loadGame = useCallback(async (id: string) => {
    setIsLoading(true);
    setError('');
    try {
      const response = await apiService.getGame(id);
      if (response.success && response.data) {
        setGame(response.data);
        if (user) {
          setMyColor(
            response.data.whitePlayerId === user.id
              ? 'white'
              : response.data.blackPlayerId === user.id
                ? 'black'
                : null
          );
        }
      } else {
        setError(response.message || tRef.current('play.gameNotFound'));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : tRef.current('play.failedToLoadGame'));
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (gameId) {
      void loadGame(gameId);
    } else {
      setGame(null);
      setMyColor(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameId]);

  // Joining the game's socket room is decoupled from the HTTP load above —
  // on a fresh page load the WebSocket handshake and the HTTP fetch race,
  // and re-emitting here on every (re)connect also makes rejoining automatic
  // after a dropped connection recovers, with no extra reconnect-handling code.
  useEffect(() => {
    if (gameId && isConnected) {
      emit('joinGame', { gameId });
    }
  }, [gameId, isConnected, emit]);

  useEffect(() => {
    if (inviteId && isConnected) {
      setError('');
      emit('joinInvite', { gameId: inviteId });
    }
  }, [inviteId, isConnected, emit]);

  useEffect(() => {
    const handleGameMove = (data: GameMoveEvent) => {
      if (gameRef.current?.id !== data.gameId) return;
      setGame((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          fen: data.fen,
          pgn: data.pgn,
          currentTurn: data.currentTurn,
          status: data.status as Game['status'],
          result: data.result as Game['result'],
          resultReason: data.resultReason,
          whiteTimeRemaining: data.whiteTimeRemaining ?? prev.whiteTimeRemaining,
          blackTimeRemaining: data.blackTimeRemaining ?? prev.blackTimeRemaining,
          moves: [
            ...prev.moves,
            {
              from: data.lastMove.from,
              to: data.lastMove.to,
              piece: '',
              san: data.lastMove.san,
              promotion: data.lastMove.promotion,
              timestamp: new Date().toISOString(),
            },
          ],
        };
      });
    };

    const handleMatchFound = (data: { gameId: string; color: 'white' | 'black'; opponentId: string }) => {
      setLobbyMode('menu');
      setMyColor(data.color);
      void navigate(`/play/${data.gameId}`);
    };

    const handleInviteCreated = (data: { gameId: string }) => {
      setInviteLink(`${window.location.origin}/play/invite/${data.gameId}`);
    };

    const handleInviteJoined = (data: { gameId: string; color: 'white' | 'black'; opponentId: string }) => {
      setLobbyMode('menu');
      setMyColor(data.color);
      setJoiningInvite(false);
      void navigate(`/play/${data.gameId}`);
    };

    const handleGameError = (data: { message: string }) => {
      setError(data.message);
      setJoiningInvite(false);
    };
    const handleOpponentDisconnected = (data: { gameId: string }) => {
      if (gameRef.current?.id === data.gameId) {
        setOpponentLeft(true);
      }
    };
    const handleOpponentReconnected = (data: { gameId: string }) => {
      if (gameRef.current?.id === data.gameId) {
        setOpponentLeft(false);
      }
    };

    on('gameMove', handleGameMove);
    on('matchFound', handleMatchFound);
    on('inviteCreated', handleInviteCreated);
    on('inviteJoined', handleInviteJoined);
    on('gameError', handleGameError);
    on('opponentDisconnected', handleOpponentDisconnected);
    on('opponentReconnected', handleOpponentReconnected);

    return () => {
      off('gameMove', handleGameMove);
      off('matchFound', handleMatchFound);
      off('inviteCreated', handleInviteCreated);
      off('inviteJoined', handleInviteJoined);
      off('gameError', handleGameError);
      off('opponentDisconnected', handleOpponentDisconnected);
      off('opponentReconnected', handleOpponentReconnected);
    };
  }, [on, off, navigate]);

  const selectedTimeControl = TIME_CONTROLS.find((t) => t.id === timeControlId)!;

  async function startAIGame() {
    setError('');
    setStartingGame(true);
    try {
      const response = await apiService.createGame({
        opponent: 'ai',
        aiDifficulty: difficulty,
        color: side,
        timeControl: selectedTimeControl.value,
      });
      if (response.success && response.data) {
        void navigate(`/play/${response.data.id}`);
      } else {
        setError(response.message || t('play.failedToStartGame'));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('play.failedToStartGame'));
    } finally {
      setStartingGame(false);
    }
  }

  function startMatchmaking() {
    setError('');
    setLobbyMode('findingMatch');
    emit('findMatch', { timeControl: selectedTimeControl.value });
  }

  function cancelMatchmaking() {
    emit('cancelFindMatch');
    setLobbyMode('menu');
  }

  function startInvite() {
    setError('');
    setInviteLink('');
    setLobbyMode('awaitingFriend');
    emit('createInvite', { timeControl: selectedTimeControl.value, color: side });
  }

  function cancelInvite() {
    setLobbyMode('menu');
    setInviteLink('');
  }

  async function copyInviteLink() {
    if (!inviteLink) return;
    try {
      await navigator.clipboard.writeText(inviteLink);
      setInviteCopied(true);
      setTimeout(() => setInviteCopied(false), 2000);
    } catch {
      setError(t('play.copyFailed'));
    }
  }

  async function handleMove(from: string, to: string, promotion?: string) {
    if (!game) return;

    const vsAI = game.isWhiteAI || game.isBlackAI;
    try {
      if (vsAI) {
        const response = await apiService.makeMove(game.id, from, to, promotion);
        if (response.success && response.data) {
          setGame(response.data);
        } else {
          setError(response.message || t('play.illegalMove'));
        }
      } else {
        const sent = emit('makeMove', { gameId: game.id, from, to, promotion });
        if (!sent) {
          setError(t('play.connectionLost'));
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('play.failedToMove'));
    }
  }

  async function handleResign() {
    if (!game) return;
    setConfirmingResign(false);

    const vsAI = game.isWhiteAI || game.isBlackAI;
    if (vsAI) {
      try {
        const response = await apiService.resignGame(game.id);
        if (response.success && response.data) {
          setGame(response.data);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : t('play.failedToResign'));
      }
    } else {
      // PvP games are authoritative on the socket layer, so resigning must
      // go through it too — the HTTP endpoint would leave the server's live
      // in-memory game state out of sync with what the opponent sees.
      emit('resignGame', { gameId: game.id });
    }
  }

  // ── Joining a friend's invite ────────────────────────────────────────
  if (inviteId) {
    if (error) {
      return (
        <div className="relative min-h-screen flex flex-col items-center justify-center gap-5 px-5 pt-16">
          <AnimatedBackground />
          <p className="text-crimson-400">{error}</p>
          <button onClick={() => void navigate('/play')} className="btn-ghost px-6 py-2.5 text-sm">
            {t('play.backToLobby')}
          </button>
        </div>
      );
    }

    return (
      <div className="relative min-h-screen flex items-center justify-center px-5 pt-16">
        <AnimatedBackground />
        <div className="flex items-center gap-3 text-ink-300">
          <Loader2 className="w-5 h-5 animate-spin text-accent-400" />
          {joiningInvite ? t('play.joiningFriend') : t('play.connecting')}
        </div>
      </div>
    );
  }

  // ── In-game view ──────────────────────────────────────────────────────
  if (gameId) {
    if (isLoading) {
      return (
        <div className="relative min-h-screen flex items-center justify-center px-5 pt-16">
          <AnimatedBackground />
          <div className="flex items-center gap-3 text-ink-300">
            <Loader2 className="w-5 h-5 animate-spin text-accent-400" />
            {t('play.loadingGame')}
          </div>
        </div>
      );
    }

    if (error && !game) {
      return (
        <div className="relative min-h-screen flex flex-col items-center justify-center gap-5 px-5 pt-16">
          <AnimatedBackground />
          <p className="text-crimson-400">{error}</p>
          <button onClick={() => void navigate('/play')} className="btn-ghost px-6 py-2.5 text-sm">
            {t('play.backToLobby')}
          </button>
        </div>
      );
    }

    if (!game) return null;

    const isMyTurn = myColor === game.currentTurn && game.status === 'active';

    return (
      <div className="relative min-h-screen pt-24 pb-16 px-5 sm:px-8">
        <AnimatedBackground />
        <div className="max-w-6xl mx-auto grid lg:grid-cols-[1fr_360px] gap-8 items-start">
          <div className="flex flex-col items-center lg:items-end gap-4 animate-scale-in">
            <BoardViewToggle view={boardView} onChange={setBoardView} />

            <div className="relative">
              <div className="absolute -inset-6 bg-accent-500/10 blur-3xl rounded-full" />
              <div className="relative p-3 rounded-2xl bg-gradient-to-br from-ink-800 to-ink-900 shadow-2xl ring-1 ring-ink-700/50">
                {boardView === '3d' ? (
                  <Suspense fallback={<BoardLoading />}>
                    <ChessBoard3D
                      fen={game.fen}
                      orientation={myColor ?? 'white'}
                      interactive={isMyTurn}
                      lastMove={game.moves[game.moves.length - 1]}
                      onMove={(from, to, promotion) => void handleMove(from, to, promotion)}
                    />
                  </Suspense>
                ) : (
                  <ChessBoard
                    fen={game.fen}
                    orientation={myColor ?? 'white'}
                    interactive={isMyTurn}
                    lastMove={game.moves[game.moves.length - 1]}
                    onMove={(from, to, promotion) => void handleMove(from, to, promotion)}
                  />
                )}
              </div>
            </div>
          </div>

          <aside className="space-y-5 animate-fade-up" style={{ animationDelay: '0.1s' }}>
            <div className="glass-card rounded-3xl p-6">
              <h2 className="text-xs uppercase tracking-[0.2em] text-ink-400 mb-3">{t('play.gameStatus')}</h2>
              {game.status === 'active' ? (
                <p className={`font-serif text-2xl font-semibold ${isMyTurn ? 'text-accent-300' : 'text-ink-200'}`}>
                  {isMyTurn
                    ? t('play.yourTurn')
                    : t('play.waitingFor', {
                        color: game.currentTurn === 'white' ? t('play.white') : t('play.black'),
                      })}
                </p>
              ) : (
                <p className="font-serif text-2xl font-semibold text-ink-50">{resultLabel(game, t)}</p>
              )}
              {opponentLeft && game.status === 'active' && (
                <p className="mt-3 text-sm text-crimson-400 flex items-center gap-1.5">
                  <X className="w-3.5 h-3.5" />
                  {t('play.opponentDisconnected')}
                </p>
              )}
              {error && <p className="mt-3 text-sm text-crimson-400">{error}</p>}
            </div>

            {canReview && (
              <GameReviewPanel
                review={gameReview.review}
                isGenerating={gameReview.isGenerating}
                error={gameReview.error}
                unavailableReason={gameReview.unavailableReason}
                onStart={gameReview.start}
                onRetry={gameReview.retry}
              />
            )}

            {game.timeControl && game.whiteTimeRemaining !== undefined && game.blackTimeRemaining !== undefined && (
              <div className="glass-card rounded-3xl p-6 space-y-3">
                <h2 className="text-xs uppercase tracking-[0.2em] text-ink-400 mb-1">{t('play.clocks')}</h2>
                <GameClock
                  label={t('play.white')}
                  secondsRemaining={game.whiteTimeRemaining}
                  isRunning={game.status === 'active' && game.currentTurn === 'white'}
                  isLow={game.whiteTimeRemaining <= 30}
                />
                <GameClock
                  label={t('play.black')}
                  secondsRemaining={game.blackTimeRemaining}
                  isRunning={game.status === 'active' && game.currentTurn === 'black'}
                  isLow={game.blackTimeRemaining <= 30}
                />
              </div>
            )}

            <div className="glass-card rounded-3xl p-6">
              <h2 className="text-xs uppercase tracking-[0.2em] text-ink-400 mb-3">{t('play.moves')}</h2>
              <ol className="max-h-72 overflow-y-auto space-y-1 font-mono text-sm text-ink-300 pr-1">
                {game.moves.length === 0 && <li className="text-ink-500 font-sans">{t('play.noMoves')}</li>}
                {game.moves.map((move, i) => (
                  <li key={i} className={i % 2 === 0 ? 'text-ink-200' : 'text-ink-400'}>
                    {i % 2 === 0 ? `${i / 2 + 1}. ` : ''}
                    {move.san}
                  </li>
                ))}
              </ol>
            </div>

            {game.status === 'active' && myColor && (
              <button
                onClick={() => setConfirmingResign(true)}
                className="btn-danger w-full py-3 inline-flex items-center justify-center gap-2 text-sm"
              >
                <Flag className="w-4 h-4" />
                {t('play.resign')}
              </button>
            )}
            {game.status !== 'active' && (
              <button
                onClick={() => void navigate('/play')}
                className="btn-gold w-full py-3 inline-flex items-center justify-center gap-2 text-sm"
              >
                <ArrowLeft className="w-4 h-4" />
                {t('play.backToLobby')}
              </button>
            )}
          </aside>
        </div>

        {confirmingResign && (
          <ResignConfirmModal
            onConfirm={() => void handleResign()}
            onClose={() => setConfirmingResign(false)}
          />
        )}
      </div>
    );
  }

  // ── Lobby ─────────────────────────────────────────────────────────────
  return (
    <div className="relative min-h-screen pt-24 pb-20 px-5 sm:px-8">
      <AnimatedBackground />
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <p className="text-xs uppercase tracking-[0.3em] text-accent-400 mb-3 animate-fade-up">{t('play.configure')}</p>
          <h1 className="font-serif text-5xl sm:text-6xl font-semibold text-ink-50 animate-fade-up" style={{ animationDelay: '0.1s' }}>
            {t('play.setTheBoard')}
          </h1>
          <p className="mt-4 text-ink-300 max-w-xl mx-auto animate-fade-up" style={{ animationDelay: '0.2s' }}>
            {t('play.setTheBoardSubtitle')}
          </p>
        </div>

        {error && (
          <div className="max-w-xl mx-auto mb-8 px-4 py-3 rounded-xl bg-crimson-500/10 border border-crimson-500/30 text-crimson-400 text-sm text-center animate-fade-in">
            {error}
          </div>
        )}

        {lobbyMode === 'findingMatch' ? (
          <div className="max-w-md mx-auto glass-card rounded-3xl p-10 text-center animate-scale-in">
            <div className="flex justify-center mb-5">
              <Loader2 className="w-10 h-10 text-accent-400 animate-spin" />
            </div>
            <h2 className="font-serif text-2xl font-semibold text-ink-50">{t('play.findingOpponent')}</h2>
            <p className="text-ink-400 text-sm mt-2">{t('play.findingOpponentDesc')}</p>
            <button onClick={cancelMatchmaking} className="btn-ghost w-full py-3 mt-7 text-sm">
              {t('common.cancel')}
            </button>
          </div>
        ) : lobbyMode === 'awaitingFriend' ? (
          <div className="max-w-md mx-auto glass-card rounded-3xl p-10 text-center animate-scale-in">
            <div className="flex justify-center mb-5">
              <div className="w-16 h-16 rounded-2xl bg-accent-500/15 flex items-center justify-center">
                <Link2 className="w-7 h-7 text-accent-400" />
              </div>
            </div>
            <h2 className="font-serif text-2xl font-semibold text-ink-50">{t('play.sendLinkTitle')}</h2>
            <p className="text-ink-400 text-sm mt-2">
              {t('play.sendLinkDesc')}
            </p>

            {inviteLink ? (
              <div className="mt-6 flex items-center gap-2 glass rounded-xl p-2 pl-4">
                <span className="flex-1 truncate text-left text-sm text-ink-200 font-mono">{inviteLink}</span>
                <button
                  onClick={() => void copyInviteLink()}
                  className="btn-gold px-4 py-2.5 text-sm inline-flex items-center gap-1.5 shrink-0"
                >
                  {inviteCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {inviteCopied ? t('play.copied') : t('play.copy')}
                </button>
              </div>
            ) : (
              <div className="mt-6 flex justify-center">
                <Loader2 className="w-6 h-6 text-accent-400 animate-spin" />
              </div>
            )}

            <button onClick={cancelInvite} className="btn-ghost w-full py-3 mt-7 text-sm">
              {t('common.cancel')}
            </button>
          </div>
        ) : (
          <div className="grid lg:grid-cols-[1fr_380px] gap-8">
            <div className="space-y-6">
              <Section icon={Clock} title={t('play.timeControl')} delay={0.3}>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {TIME_CONTROLS.map((tc) => (
                    <button
                      key={tc.id}
                      onClick={() => setTimeControlId(tc.id)}
                      className={`relative p-4 rounded-2xl border text-left transition-all duration-300 ${
                        timeControlId === tc.id
                          ? 'border-accent-400 bg-accent-500/10'
                          : 'border-ink-700/50 bg-ink-900/30 hover:border-ink-600'
                      }`}
                    >
                      <div className="font-serif text-2xl font-semibold text-ink-50">{t(tc.labelKey)}</div>
                      <div className="text-accent-300 font-mono text-sm mt-0.5">{tc.time}</div>
                      <div className="text-xs text-ink-400 mt-1">{t(tc.descKey)}</div>
                      {timeControlId === tc.id && (
                        <span className="absolute top-3 right-3 w-5 h-5 rounded-full bg-accent-400 flex items-center justify-center animate-scale-in">
                          <Check className="w-3 h-3 text-ink-950" />
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </Section>

              <Section icon={Swords} title={t('play.aiOpponent')} delay={0.4}>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {DIFFICULTIES.map((d) => (
                    <button
                      key={d.level}
                      onClick={() => setDifficulty(d.level)}
                      className={`relative p-4 rounded-2xl border text-center transition-all duration-300 ${
                        difficulty === d.level
                          ? 'border-accent-400 bg-accent-500/10'
                          : 'border-ink-700/50 bg-ink-900/30 hover:border-ink-600'
                      }`}
                    >
                      <div className="font-serif text-lg font-semibold text-ink-50">{t(d.labelKey)}</div>
                      <div className="text-xs text-ink-400 mt-1">{t('play.elo', { elo: d.elo })}</div>
                      {difficulty === d.level && (
                        <span className="absolute top-3 right-3 w-5 h-5 rounded-full bg-accent-400 flex items-center justify-center animate-scale-in">
                          <Check className="w-3 h-3 text-ink-950" />
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </Section>

              <Section icon={ChessKingIcon} title={t('play.yourSide')} delay={0.5}>
                <div className="grid grid-cols-3 gap-3">
                  {([
                    { id: 'white' as const, label: t('play.white'), piece: { type: 'k' as const, color: 'w' as const } },
                    { id: 'random' as const, label: t('play.random'), piece: null },
                    { id: 'black' as const, label: t('play.black'), piece: { type: 'k' as const, color: 'b' as const } },
                  ]).map((s) => (
                    <button
                      key={s.id}
                      onClick={() => setSide(s.id)}
                      className={`p-5 rounded-2xl border flex flex-col items-center gap-2 transition-all duration-300 ${
                        side === s.id
                          ? 'border-accent-400 bg-accent-500/10'
                          : 'border-ink-700/50 bg-ink-900/30 hover:border-ink-600'
                      }`}
                    >
                      {s.piece ? (
                        <ChessPiece type={s.piece.type} color={s.piece.color} size="lg" />
                      ) : (
                        <span className="text-4xl text-ink-400">?</span>
                      )}
                      <span className="text-sm font-medium text-ink-200">{s.label}</span>
                    </button>
                  ))}
                </div>
              </Section>
            </div>

            <div className="lg:sticky lg:top-24 h-fit space-y-5">
              <div className="glass-card rounded-3xl p-6 animate-scale-in" style={{ animationDelay: '0.4s' }}>
                <h3 className="text-xs uppercase tracking-[0.2em] text-ink-400 mb-4 flex items-center gap-2">
                  <Bot className="w-3.5 h-3.5" />
                  {t('play.playVsAI')}
                </h3>
                <div className="space-y-2.5 mb-5">
                  <SummaryRow label={t('play.summaryTime')} value={t(selectedTimeControl.labelKey)} />
                  <SummaryRow
                    label={t('play.summaryOpponent')}
                    value={t(DIFFICULTIES.find((d) => d.level === difficulty)!.labelKey)}
                  />
                  <SummaryRow
                    label={t('play.summarySide')}
                    value={side === 'random' ? t('play.random') : side === 'white' ? t('play.white') : t('play.black')}
                  />
                </div>
                <button
                  onClick={() => void startAIGame()}
                  disabled={startingGame}
                  className="btn-gold w-full py-4 inline-flex items-center justify-center gap-2 group text-base disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {startingGame ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <PlayIcon className="w-5 h-5 transition-transform group-hover:scale-110" />
                  )}
                  {t('play.startGame')}
                </button>
              </div>

              <div className="glass-card rounded-3xl p-6 animate-scale-in" style={{ animationDelay: '0.5s' }}>
                <h3 className="text-xs uppercase tracking-[0.2em] text-ink-400 mb-4 flex items-center gap-2">
                  <Users className="w-3.5 h-3.5" />
                  {t('play.playVsPlayer')}
                </h3>
                <p className="text-ink-300 text-sm mb-5">
                  {t('play.matchmakingDesc', { timeControl: t(selectedTimeControl.labelKey) })}
                </p>
                <button
                  onClick={startMatchmaking}
                  disabled={!isConnected}
                  className="btn-ghost w-full py-3.5 inline-flex items-center justify-center gap-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isConnected ? t('play.findMatch') : t('play.connecting')}
                </button>
              </div>

              <div className="glass-card rounded-3xl p-6 animate-scale-in" style={{ animationDelay: '0.6s' }}>
                <h3 className="text-xs uppercase tracking-[0.2em] text-ink-400 mb-4 flex items-center gap-2">
                  <Link2 className="w-3.5 h-3.5" />
                  {t('play.playFriend')}
                </h3>
                <p className="text-ink-300 text-sm mb-5">
                  {t('play.friendDesc', { timeControl: t(selectedTimeControl.labelKey) })}
                </p>
                <button
                  onClick={startInvite}
                  disabled={!isConnected}
                  className="btn-ghost w-full py-3.5 inline-flex items-center justify-center gap-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isConnected ? t('play.createInviteLink') : t('play.connecting')}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Section({
  icon: Icon,
  title,
  delay,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  delay: number;
  children: React.ReactNode;
}) {
  return (
    <div className="glass-card rounded-3xl p-6 sm:p-7 animate-fade-up" style={{ animationDelay: `${delay}s` }}>
      <div className="flex items-center gap-2.5 mb-5">
        <div className="w-9 h-9 rounded-xl bg-accent-500/15 flex items-center justify-center">
          <Icon className="w-4.5 h-4.5 text-accent-400" />
        </div>
        <h2 className="font-serif text-2xl font-semibold text-ink-50">{title}</h2>
      </div>
      {children}
    </div>
  );
}

/** Placeholder sized like the 3D board so switching views doesn't jump the layout. */
function BoardLoading() {
  const { t } = useTranslation();
  return (
    <div
      className="flex items-center justify-center rounded-lg bg-ink-900/60"
      style={{ width: 'clamp(280px, 74vw, 620px)', aspectRatio: '1 / 1' }}
    >
      <div className="flex items-center gap-3 text-ink-400 text-sm">
        <Loader2 className="w-5 h-5 animate-spin text-accent-400" />
        {t('play.loading3D')}
      </div>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-ink-400">{label}</span>
      <span className="text-ink-100 font-medium">{value}</span>
    </div>
  );
}

function ChessKingIcon({ className }: { className?: string }) {
  return <ChessPiece type="k" color="w" size="sm" className={className} />;
}

function ResignConfirmModal({ onConfirm, onClose }: { onConfirm: () => void; onClose: () => void }) {
  const { t } = useTranslation();
  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 animate-fade-in"
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-ink-950/80 backdrop-blur-sm" />
      <div
        className="relative glass-card rounded-3xl max-w-sm w-full p-8 animate-scale-in text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto w-12 h-12 rounded-2xl bg-crimson-500/15 flex items-center justify-center mb-5">
          <Flag className="w-5 h-5 text-crimson-400" />
        </div>
        <h2 className="font-serif text-2xl font-semibold text-ink-50 mb-2">{t('play.resignConfirmTitle')}</h2>
        <p className="text-ink-400 text-sm mb-7">
          {t('play.resignConfirmBody')}
        </p>
        <div className="flex gap-3">
          <button onClick={onClose} className="btn-ghost flex-1 py-3 text-sm">
            {t('common.cancel')}
          </button>
          <button onClick={onConfirm} className="btn-danger flex-1 py-3 text-sm">
            {t('play.resign')}
          </button>
        </div>
      </div>
    </div>
  );
}
