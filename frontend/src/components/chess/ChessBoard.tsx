import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Chess, Square } from 'chess.js';
import { pieceGlyph } from './pieceGlyphs';

interface ChessBoardProps {
  fen: string;
  orientation: 'white' | 'black';
  interactive: boolean;
  lastMove?: { from: string; to: string };
  onMove: (from: string, to: string, promotion?: string) => void;
  /** Caps the per-square size. Admin dialogs need a smaller board than the
   * game page so it fits beside a side panel. */
  maxSquarePx?: number;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

export function ChessBoard({
  fen,
  orientation,
  interactive,
  lastMove,
  onMove,
  maxSquarePx = 76,
}: ChessBoardProps) {
  const { t } = useTranslation();
  const [selected, setSelected] = useState<Square | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{ from: Square; to: Square } | null>(null);

  const chess = useMemo(() => new Chess(fen), [fen]);

  // Any position change invalidates an in-flight interaction. Without this a
  // promotion dialog left open when the opponent moves would submit a move for
  // a position that no longer exists, and keep blocking input until unmount.
  useEffect(() => {
    setSelected(null);
    setPendingPromotion(null);
  }, [fen]);

  const legalTargets = useMemo(() => {
    if (!selected) return new Set<string>();
    const moves = chess.moves({ square: selected, verbose: true });
    return new Set(moves.map((m) => m.to));
  }, [chess, selected]);

  const files = orientation === 'white' ? FILES : [...FILES].reverse();
  const ranks = orientation === 'white' ? RANKS : [...RANKS].reverse();

  function handleSquareClick(square: Square) {
    if (!interactive || pendingPromotion) return;

    const piece = chess.get(square);

    if (selected === square) {
      setSelected(null);
      return;
    }

    if (selected && legalTargets.has(square)) {
      const movingPiece = chess.get(selected);
      const isPromotion = movingPiece?.type === 'p' && (square[1] === '8' || square[1] === '1');

      if (isPromotion) {
        setPendingPromotion({ from: selected, to: square });
      } else {
        onMove(selected, square);
      }
      setSelected(null);
      return;
    }

    if (piece && piece.color === chess.turn()) {
      setSelected(square);
    } else {
      setSelected(null);
    }
  }

  function choosePromotion(piece: 'q' | 'r' | 'b' | 'n') {
    if (!pendingPromotion) return;
    onMove(pendingPromotion.from, pendingPromotion.to, piece);
    setPendingPromotion(null);
  }

  const inCheckSquare = useMemo(() => {
    if (!chess.isCheck()) return null;
    const turn = chess.turn();
    const board = chess.board();
    for (const row of board) {
      for (const sq of row) {
        if (sq && sq.type === 'k' && sq.color === turn) {
          return sq.square;
        }
      }
    }
    return null;
  }, [chess]);

  return (
    <div className="relative inline-block">
      <div className="grid grid-cols-8 rounded-lg overflow-hidden shadow-2xl ring-1 ring-ink-700/60">
        {ranks.map((rank) =>
          files.map((file) => {
            const square = `${file}${rank}` as Square;
            const piece = chess.get(square);
            const isDark = (FILES.indexOf(file) + RANKS.indexOf(rank)) % 2 === 1;
            const isSelected = selected === square;
            const isLegalTarget = legalTargets.has(square);
            const isLastMove = lastMove && (lastMove.from === square || lastMove.to === square);
            const isCheck = inCheckSquare === square;

            return (
              <button
                key={square}
                type="button"
                onClick={() => handleSquareClick(square)}
                disabled={!interactive}
                aria-label={square}
                className={`relative aspect-square flex items-center justify-center transition-colors duration-200 ${
                  isDark ? 'bg-board-dark' : 'bg-board-light'
                } ${interactive ? 'cursor-pointer' : 'cursor-default'}`}
                style={{ width: `clamp(32px, 8.5vw, ${maxSquarePx}px)` }}
              >
                {isLastMove && <div className="absolute inset-0 bg-accent-400/25" />}
                {isCheck && <div className="absolute inset-0 bg-crimson-500/40" />}
                {isSelected && <div className="absolute inset-0 ring-2 ring-inset ring-accent-400" />}

                {piece && (
                  <span
                    // Glyph tracks the square size, so it must respect the same cap.
                    style={{ fontSize: `clamp(20px, 5.8vw, ${Math.round(maxSquarePx * 0.71)}px)` }}
                    className={`piece-glyph ${
                      piece.color === 'w' ? 'piece-white' : 'piece-black'
                    } drop-shadow-md transition-transform duration-200 ${isSelected ? 'scale-110' : 'scale-100'}`}
                  >
                    {pieceGlyph(piece.type, piece.color)}
                  </span>
                )}

                {isLegalTarget &&
                  (piece ? (
                    <span className="absolute inset-[8%] rounded-full border-[3px] border-accent-400/70 pointer-events-none" />
                  ) : (
                    <span className="absolute w-[28%] h-[28%] rounded-full bg-accent-400/50 pointer-events-none" />
                  ))}

                {file === files[0] && (
                  <span
                    className={`absolute top-0.5 left-1 text-[10px] font-semibold pointer-events-none ${
                      isDark ? 'text-board-light' : 'text-board-dark'
                    }`}
                  >
                    {rank}
                  </span>
                )}
                {rank === ranks[ranks.length - 1] && (
                  <span
                    className={`absolute bottom-0.5 right-1 text-[10px] font-semibold pointer-events-none ${
                      isDark ? 'text-board-light' : 'text-board-dark'
                    }`}
                  >
                    {file}
                  </span>
                )}
              </button>
            );
          })
        )}
      </div>

      {pendingPromotion && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-ink-950/70 backdrop-blur-sm rounded-lg animate-fade-in">
          <div className="glass-card rounded-2xl p-6 text-center animate-scale-in">
            <p className="text-sm font-medium text-ink-200 mb-4">{t('play.promoteTo')}</p>
            <div className="flex gap-2.5">
              {(['q', 'r', 'b', 'n'] as const).map((piece) => (
                <button
                  key={piece}
                  type="button"
                  onClick={() => choosePromotion(piece)}
                  className="w-14 h-14 rounded-xl glass flex items-center justify-center text-3xl hover:bg-accent-400/20 hover:border-accent-400/60 transition-all duration-200 hover:-translate-y-0.5"
                >
                  <span className={chess.turn() === 'w' ? 'piece-white piece-glyph' : 'piece-black piece-glyph'}>
                    {pieceGlyph(piece, chess.turn())}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
