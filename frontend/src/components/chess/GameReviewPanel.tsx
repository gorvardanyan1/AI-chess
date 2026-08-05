import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Brain,
  ChevronDown,
  Lightbulb,
  Loader2,
  RefreshCw,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import { ChessBoard } from './ChessBoard';
import type { GameReview, MoveQuality, ReviewAccuracy, ReviewMoveHighlight } from '../../types/game.types';

interface GameReviewPanelProps {
  review: GameReview | null;
  isGenerating: boolean;
  error: string | null;
  unavailableReason: string | null;
  onStart: () => void;
  onRetry: () => void;
}

/** Colour per move class, mirroring how players already read these labels
 * elsewhere: gold for the engine's pick, red for the costly errors. */
const QUALITY_STYLES: Record<MoveQuality, { text: string; bg: string; ring: string }> = {
  best: { text: 'text-accent-300', bg: 'bg-accent-500/15', ring: 'ring-accent-500/30' },
  good: { text: 'text-sage-400', bg: 'bg-sage-500/15', ring: 'ring-sage-500/30' },
  inaccuracy: { text: 'text-accent-400', bg: 'bg-accent-600/15', ring: 'ring-accent-600/30' },
  mistake: { text: 'text-crimson-400', bg: 'bg-crimson-500/15', ring: 'ring-crimson-500/30' },
  blunder: { text: 'text-crimson-400', bg: 'bg-crimson-600/20', ring: 'ring-crimson-600/40' },
};

/** Accuracy is the headline number, so it gets a colour the eye can read at a
 * glance without consulting a legend. */
function accuracyTone(accuracy: number): string {
  if (accuracy >= 85) return 'text-sage-400';
  if (accuracy >= 65) return 'text-accent-300';
  if (accuracy >= 45) return 'text-accent-400';
  return 'text-crimson-400';
}

export function GameReviewPanel({
  review,
  isGenerating,
  error,
  unavailableReason,
  onStart,
  onRetry,
}: GameReviewPanelProps) {
  const { t } = useTranslation();
  const [openMoment, setOpenMoment] = useState<number | null>(null);

  // The feature is off or the game cannot be reviewed — say why, and offer
  // nothing further, since retrying would fail the same way.
  if (unavailableReason) {
    return (
      <div className="glass-card rounded-3xl p-6">
        <SectionHeading icon={Brain} title={t('review.title')} />
        <p className="mt-3 text-sm text-ink-400">
          {t(`review.unavailable.${unavailableReason}`, { defaultValue: t('review.unavailable.upstream') })}
        </p>
      </div>
    );
  }

  if (isGenerating) {
    return (
      <div className="glass-card rounded-3xl p-6">
        <SectionHeading icon={Brain} title={t('review.title')} />
        <div className="mt-5 flex flex-col items-center text-center py-4">
          <Loader2 className="w-8 h-8 text-accent-400 animate-spin" />
          <p className="mt-4 font-serif text-lg text-ink-100">{t('review.analysing')}</p>
          <p className="mt-1.5 text-sm text-ink-400">{t('review.analysingHint')}</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="glass-card rounded-3xl p-6">
        <SectionHeading icon={Brain} title={t('review.title')} />
        <p className="mt-3 text-sm text-crimson-400">{error}</p>
        <button
          onClick={onRetry}
          className="btn-ghost w-full py-3 mt-4 inline-flex items-center justify-center gap-2 text-sm"
        >
          <RefreshCw className="w-4 h-4" />
          {t('review.tryAgain')}
        </button>
      </div>
    );
  }

  if (!review || review.status !== 'ready') {
    return (
      <div className="glass-card rounded-3xl p-6">
        <SectionHeading icon={Brain} title={t('review.title')} />
        <p className="mt-3 text-sm text-ink-400">{t('review.intro')}</p>
        <button
          onClick={onStart}
          className="btn-gold w-full py-3 mt-4 inline-flex items-center justify-center gap-2 text-sm"
        >
          <Sparkles className="w-4 h-4" />
          {t('review.request')}
        </button>
      </div>
    );
  }

  return (
    <div className="glass-card rounded-3xl p-6 space-y-6 animate-fade-in">
      <SectionHeading icon={Brain} title={t('review.title')} />

      {review.accuracy && (
        <AccuracyRow
          accuracy={review.accuracy}
          opponentAccuracy={review.opponentAccuracy}
          estimatedLevel={review.estimatedLevel}
        />
      )}

      <div>
        <p className="text-sm leading-relaxed text-ink-200">{review.summary}</p>
      </div>

      {review.opening && (
        <div className="rounded-2xl bg-ink-900/40 p-4 ring-1 ring-ink-700/40">
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.15em] text-ink-400">
            <BookOpen className="w-3.5 h-3.5" />
            {t('review.opening')}
          </div>
          <p className="mt-1.5 font-serif text-base text-ink-100">{review.opening}</p>
          {review.openingAdvice && (
            <p className="mt-1.5 text-sm text-ink-300 leading-relaxed">{review.openingAdvice}</p>
          )}
        </div>
      )}

      <PointList
        icon={Award}
        title={t('review.strengths')}
        tone="text-sage-400"
        items={review.strengths}
      />
      <PointList
        icon={Target}
        title={t('review.weaknesses')}
        tone="text-crimson-400"
        items={review.weaknesses}
      />
      <PointList
        icon={Lightbulb}
        title={t('review.recommendations')}
        tone="text-accent-300"
        items={review.recommendations}
      />

      {review.keyMoments.length > 0 && (
        <div>
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.15em] text-ink-400 mb-3">
            <AlertTriangle className="w-3.5 h-3.5" />
            {t('review.keyMoments')}
          </div>
          <ul className="space-y-2">
            {review.keyMoments.map((moment, index) => (
              <KeyMomentRow
                key={`${moment.moveNumber}-${moment.san}-${index}`}
                moment={moment}
                isOpen={openMoment === index}
                onToggle={() => setOpenMoment(openMoment === index ? null : index)}
              />
            ))}
          </ul>
        </div>
      )}

      <p className="text-[11px] text-ink-500 leading-relaxed pt-1">{t('review.disclaimer')}</p>
    </div>
  );
}

function SectionHeading({ icon: Icon, title }: { icon: typeof Brain; title: string }) {
  return (
    <h2 className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-ink-400">
      <Icon className="w-4 h-4 text-accent-400" />
      {title}
    </h2>
  );
}

function AccuracyRow({
  accuracy,
  opponentAccuracy,
  estimatedLevel,
}: {
  accuracy: ReviewAccuracy;
  opponentAccuracy?: ReviewAccuracy;
  estimatedLevel?: string;
}) {
  const { t } = useTranslation();

  return (
    <div>
      <div className="flex items-end gap-6">
        <div>
          <p className="text-xs uppercase tracking-[0.15em] text-ink-400">{t('review.yourAccuracy')}</p>
          <p className={`font-serif text-4xl font-semibold ${accuracyTone(accuracy.accuracy)}`}>
            {accuracy.accuracy}
            <span className="text-xl">%</span>
          </p>
        </div>
        {opponentAccuracy && (
          <div className="pb-1">
            <p className="text-xs uppercase tracking-[0.15em] text-ink-400">
              {t('review.opponentAccuracy')}
            </p>
            <p className="font-serif text-2xl text-ink-300">{opponentAccuracy.accuracy}%</p>
          </div>
        )}
      </div>

      {estimatedLevel && (
        <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-ink-300">
          <TrendingUp className="w-3.5 h-3.5 text-accent-400" />
          {estimatedLevel}
        </p>
      )}

      <div className="mt-4 grid grid-cols-4 gap-2">
        <CountTile label={t('review.counts.best')} value={accuracy.best} tone="text-accent-300" />
        <CountTile
          label={t('review.counts.inaccuracies')}
          value={accuracy.inaccuracies}
          tone="text-accent-400"
        />
        <CountTile
          label={t('review.counts.mistakes')}
          value={accuracy.mistakes}
          tone="text-crimson-400"
        />
        <CountTile
          label={t('review.counts.blunders')}
          value={accuracy.blunders}
          tone="text-crimson-400"
        />
      </div>
    </div>
  );
}

function CountTile({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className="rounded-xl bg-ink-900/40 px-2 py-2.5 text-center ring-1 ring-ink-700/40">
      <p className={`font-serif text-xl font-semibold ${tone}`}>{value}</p>
      <p className="text-[10px] uppercase tracking-wider text-ink-500 mt-0.5 leading-tight">{label}</p>
    </div>
  );
}

function PointList({
  icon: Icon,
  title,
  tone,
  items,
}: {
  icon: typeof Award;
  title: string;
  tone: string;
  items: string[];
}) {
  if (items.length === 0) return null;

  return (
    <div>
      <div className="flex items-center gap-2 text-xs uppercase tracking-[0.15em] text-ink-400 mb-2">
        <Icon className={`w-3.5 h-3.5 ${tone}`} />
        {title}
      </div>
      <ul className="space-y-1.5">
        {items.map((item, index) => (
          <li key={index} className="flex gap-2 text-sm text-ink-200 leading-relaxed">
            <span className={`mt-1.5 h-1 w-1 shrink-0 rounded-full ${tone.replace('text-', 'bg-')}`} />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** One critical moment. Collapsed by default; expanding shows the position so
 * the advice is anchored to a board the player can actually look at. */
function KeyMomentRow({
  moment,
  isOpen,
  onToggle,
}: {
  moment: ReviewMoveHighlight;
  isOpen: boolean;
  onToggle: () => void;
}) {
  const { t } = useTranslation();
  const styles = QUALITY_STYLES[moment.quality];
  const notation = moment.color === 'white' ? `${moment.moveNumber}.` : `${moment.moveNumber}...`;

  return (
    <li className={`rounded-2xl ring-1 ${styles.ring} ${styles.bg} overflow-hidden`}>
      <button
        onClick={onToggle}
        aria-expanded={isOpen}
        className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-ink-50/5 transition-colors"
      >
        <span className="font-mono text-sm text-ink-100 shrink-0">
          {notation} {moment.san}
        </span>
        <span className={`text-xs uppercase tracking-wider ${styles.text} shrink-0`}>
          {t(`review.quality.${moment.quality}`)}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-ink-400 ml-auto shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {isOpen && (
        <div className="px-4 pb-4 space-y-3">
          {moment.comment && (
            <p className="text-sm text-ink-200 leading-relaxed">{moment.comment}</p>
          )}
          {moment.bestMoveSan && (
            <p className="text-sm text-ink-300">
              {t('review.betterMove')}{' '}
              <span className="font-mono text-accent-300">{moment.bestMoveSan}</span>
            </p>
          )}
          <ChessBoard
            fen={moment.fenBefore}
            orientation={moment.color}
            interactive={false}
            onMove={() => {}}
            maxSquarePx={32}
          />
        </div>
      )}
    </li>
  );
}
