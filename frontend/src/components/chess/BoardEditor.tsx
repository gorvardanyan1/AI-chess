import { useMemo, useState } from 'react';
import { Trash2, RotateCcw, Eraser } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { pieceGlyph } from './pieceGlyphs';
import {
  boardToFen,
  fenToBoard,
  EMPTY_FEN,
  START_FEN,
  FILES,
  RANKS,
  type BoardMap,
} from './boardEditorFen';

interface BoardEditorProps {
  fen: string;
  onChange: (fen: string) => void;
}

const PIECE_TYPES = ['k', 'q', 'r', 'b', 'n', 'p'] as const;

type TrayPiece = { type: (typeof PIECE_TYPES)[number]; color: 'w' | 'b' } | 'erase';

export function BoardEditor({ fen, onChange }: BoardEditorProps) {
  const { t } = useTranslation();
  const [selectedTray, setSelectedTray] = useState<TrayPiece | null>(null);

  const board = useMemo(() => fenToBoard(fen), [fen]);
  const turn: 'w' | 'b' = fen.split(' ')[1] === 'b' ? 'b' : 'w';

  function setSquare(square: string, piece: { type: string; color: 'w' | 'b' } | null) {
    const next: BoardMap = { ...board };
    if (piece) {
      next[square] = piece;
    } else {
      delete next[square];
    }
    onChange(boardToFen(next, turn));
  }

  function handleSquareClick(square: string) {
    if (selectedTray === 'erase') {
      setSquare(square, null);
      return;
    }
    if (selectedTray) {
      setSquare(square, { type: selectedTray.type, color: selectedTray.color });
      return;
    }
    // With nothing selected in the tray, clicking a piece removes it — the
    // quickest way to clear a stray piece without switching tools.
    if (board[square]) setSquare(square, null);
  }

  function handleDrop(e: React.DragEvent, square: string) {
    e.preventDefault();
    const data = e.dataTransfer.getData('text/plain');
    if (!data) return;

    if (data === 'erase') {
      setSquare(square, null);
      return;
    }
    if (data.startsWith('move:')) {
      const from = data.slice(5);
      const piece = board[from];
      if (!piece || from === square) return;
      const next: BoardMap = { ...board };
      delete next[from];
      next[square] = piece;
      onChange(boardToFen(next, turn));
      return;
    }
    const [color, type] = data.split(':');
    if (color !== 'w' && color !== 'b') return;
    setSquare(square, { type, color });
  }

  function setTurn(nextTurn: 'w' | 'b') {
    onChange(boardToFen(board, nextTurn));
  }

  return (
    <div className="flex flex-col lg:flex-row gap-6 items-start">
      <div className="shrink-0 mx-auto lg:mx-0">
        <div className="grid grid-cols-8 rounded-lg overflow-hidden shadow-2xl ring-1 ring-ink-700/60">
          {RANKS.map((rank) =>
            FILES.map((file) => {
              const square = `${file}${rank}`;
              const piece = board[square];
              const isDark = (FILES.indexOf(file) + RANKS.indexOf(rank)) % 2 === 1;

              return (
                <div
                  key={square}
                  role="button"
                  tabIndex={0}
                  aria-label={square}
                  onClick={() => handleSquareClick(square)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleSquareClick(square);
                    }
                  }}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => handleDrop(e, square)}
                  className={`relative aspect-square flex items-center justify-center cursor-pointer transition-colors ${
                    isDark ? 'bg-board-dark' : 'bg-board-light'
                  } hover:brightness-110`}
                  style={{ width: 'clamp(30px, 6.5vw, 58px)' }}
                >
                  {piece && (
                    <span
                      draggable
                      onDragStart={(e) => e.dataTransfer.setData('text/plain', `move:${square}`)}
                      className={`piece-glyph text-[clamp(18px,4.4vw,40px)] cursor-grab active:cursor-grabbing ${
                        piece.color === 'w' ? 'piece-white' : 'piece-black'
                      } drop-shadow-md`}
                    >
                      {pieceGlyph(piece.type, piece.color)}
                    </span>
                  )}

                  {file === 'a' && (
                    <span
                      className={`absolute top-0.5 left-1 text-[9px] font-semibold pointer-events-none ${
                        isDark ? 'text-board-light' : 'text-board-dark'
                      }`}
                    >
                      {rank}
                    </span>
                  )}
                  {rank === '1' && (
                    <span
                      className={`absolute bottom-0.5 right-1 text-[9px] font-semibold pointer-events-none ${
                        isDark ? 'text-board-light' : 'text-board-dark'
                      }`}
                    >
                      {file}
                    </span>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Wide enough for the piece tray rows not to wrap mid-row. */}
      <div className="w-full lg:flex-1 lg:min-w-[240px] space-y-5">
        <div>
          <p className="text-xs uppercase tracking-wider text-ink-400 mb-2">{t('puzzles.pieceTray')}</p>
          <p className="text-xs text-ink-500 mb-3">{t('puzzles.trayHint')}</p>

          {(['w', 'b'] as const).map((color) => (
            <div key={color} className="flex gap-1.5 mb-2">
              {PIECE_TYPES.map((type) => {
                const isSelected =
                  selectedTray !== null &&
                  selectedTray !== 'erase' &&
                  selectedTray.type === type &&
                  selectedTray.color === color;

                return (
                  <button
                    key={`${color}${type}`}
                    type="button"
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData('text/plain', `${color}:${type}`)}
                    onClick={() => setSelectedTray(isSelected ? null : { type, color })}
                    title={t(`puzzles.piece_${type}`)}
                    className={`w-11 h-11 rounded-lg glass flex items-center justify-center text-2xl transition-all duration-200 cursor-grab active:cursor-grabbing ${
                      isSelected
                        ? 'ring-2 ring-accent-400 bg-accent-500/20'
                        : 'hover:bg-ink-800/60 hover:-translate-y-0.5'
                    }`}
                  >
                    <span className={`piece-glyph ${color === 'w' ? 'piece-white' : 'piece-black'}`}>
                      {pieceGlyph(type, color)}
                    </span>
                  </button>
                );
              })}
            </div>
          ))}

          <button
            type="button"
            draggable
            onDragStart={(e) => e.dataTransfer.setData('text/plain', 'erase')}
            onClick={() => setSelectedTray(selectedTray === 'erase' ? null : 'erase')}
            className={`mt-1 px-3 py-2 rounded-lg glass text-xs inline-flex items-center gap-2 transition-all duration-200 ${
              selectedTray === 'erase'
                ? 'ring-2 ring-crimson-400 bg-crimson-500/20 text-crimson-200'
                : 'text-ink-300 hover:bg-ink-800/60'
            }`}
          >
            <Eraser className="w-3.5 h-3.5" />
            {t('puzzles.eraser')}
          </button>
        </div>

        <div>
          <p className="text-xs uppercase tracking-wider text-ink-400 mb-2">{t('puzzles.sideToMove')}</p>
          <div className="flex gap-2">
            {(['w', 'b'] as const).map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => setTurn(color)}
                className={`px-4 py-2 rounded-lg text-sm transition-all duration-200 ${
                  turn === color
                    ? 'bg-accent-500/20 border border-accent-400/60 text-accent-200'
                    : 'glass text-ink-300 hover:bg-ink-800/60'
                }`}
              >
                {color === 'w' ? t('play.white') : t('play.black')}
              </button>
            ))}
          </div>
          <p className="text-xs text-ink-500 mt-2">{t('puzzles.sideToMoveHint')}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onChange(START_FEN)}
            className="btn-ghost px-3 py-2 text-xs inline-flex items-center gap-2"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {t('puzzles.resetToStart')}
          </button>
          <button
            type="button"
            onClick={() => onChange(EMPTY_FEN)}
            className="btn-ghost px-3 py-2 text-xs inline-flex items-center gap-2"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {t('puzzles.clearBoard')}
          </button>
        </div>

        <div>
          <label htmlFor="fenInput" className="block text-xs uppercase tracking-wider text-ink-400 mb-2">
            {t('puzzles.fen')}
          </label>
          <input
            id="fenInput"
            type="text"
            value={fen}
            onChange={(e) => onChange(e.target.value)}
            spellCheck={false}
            className="w-full glass rounded-xl px-3 py-2.5 text-xs font-mono text-ink-200 focus:outline-none focus:border-accent-400/60 transition-colors"
          />
          <p className="text-xs text-ink-500 mt-1.5">{t('puzzles.fenHint')}</p>
        </div>
      </div>
    </div>
  );
}
