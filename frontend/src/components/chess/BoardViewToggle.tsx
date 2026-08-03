import { Box, Grid2x2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { BoardView } from '../../hooks/useBoardView';

interface BoardViewToggleProps {
  view: BoardView;
  onChange: (view: BoardView) => void;
}

const OPTIONS: { id: BoardView; labelKey: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: '2d', labelKey: 'play.view2D', icon: Grid2x2 },
  { id: '3d', labelKey: 'play.view3D', icon: Box },
];

export function BoardViewToggle({ view, onChange }: BoardViewToggleProps) {
  const { t } = useTranslation();
  return (
    <div className="inline-flex items-center gap-1 p-1 rounded-full glass" role="group" aria-label={t('play.boardView')}>
      {OPTIONS.map(({ id, labelKey, icon: Icon }) => {
        const active = view === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onChange(id)}
            aria-pressed={active}
            className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-medium transition-all duration-300 ${
              active
                ? 'bg-gradient-to-r from-accent-400 to-accent-500 text-ink-950 shadow-[0_0_18px_rgba(245,166,35,0.35)]'
                : 'text-ink-300 hover:text-ink-50'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {t(labelKey)}
          </button>
        );
      })}
    </div>
  );
}
