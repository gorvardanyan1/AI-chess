import { useEffect, useState } from 'react';

export type PieceType = 'k' | 'q' | 'r' | 'b' | 'n' | 'p';
export type PieceColor = 'w' | 'b';

const GLYPHS: Record<PieceColor, Record<PieceType, string>> = {
  w: { k: '♔', q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' },
  b: { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' },
};

interface ChessPieceProps {
  type: PieceType;
  color: PieceColor;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  glow?: boolean;
  className?: string;
}

const SIZE_CLASS: Record<NonNullable<ChessPieceProps['size']>, string> = {
  sm: 'text-2xl',
  md: 'text-4xl',
  lg: 'text-6xl',
  xl: 'text-8xl',
};

export function ChessPiece({ type, color, size = 'md', glow, className = '' }: ChessPieceProps) {
  return (
    <span
      className={`piece-glyph ${SIZE_CLASS[size]} ${color === 'w' ? 'piece-white' : 'piece-black'} ${
        glow ? 'piece-glow' : ''
      } ${className}`}
      aria-label={`${color === 'w' ? 'White' : 'Black'} ${type}`}
    >
      {GLYPHS[color][type]}
    </span>
  );
}

export type Square = { piece: { type: PieceType; color: PieceColor } | null };

export const STARTING_BOARD: Square[][] = (() => {
  const back: PieceType[] = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
  const board: Square[][] = Array.from({ length: 8 }, () =>
    Array.from({ length: 8 }, () => ({ piece: null as Square['piece'] }))
  );
  for (let i = 0; i < 8; i++) {
    board[0][i].piece = { type: back[i], color: 'b' };
    board[1][i].piece = { type: 'p', color: 'b' };
    board[6][i].piece = { type: 'p', color: 'w' };
    board[7][i].piece = { type: back[i], color: 'w' };
  }
  return board;
})();

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

interface ChessBoardProps {
  board?: Square[][];
  interactive?: boolean;
  showCoordinates?: boolean;
  highlightLastMove?: boolean;
  className?: string;
}

export function ChessBoard({
  board = STARTING_BOARD,
  interactive = false,
  showCoordinates = true,
  highlightLastMove = false,
  className = '',
}: ChessBoardProps) {
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [hovered, setHovered] = useState<[number, number] | null>(null);

  return (
    <div className={`relative inline-block ${className}`}>
      <div className="grid grid-cols-8 rounded-lg overflow-hidden shadow-2xl ring-1 ring-ink-700/60">
        {board.map((row, r) =>
          row.map((sq, c) => {
            const isDark = (r + c) % 2 === 1;
            const isSelected = selected && selected[0] === r && selected[1] === c;
            const isHovered = hovered && hovered[0] === r && hovered[1] === c;
            const showFile = r === 7;
            const showRank = c === 0;
            return (
              <div
                key={`${r}-${c}`}
                onClick={() => interactive && setSelected([r, c])}
                onMouseEnter={() => interactive && setHovered([r, c])}
                onMouseLeave={() => interactive && setHovered(null)}
                className={`relative aspect-square flex items-center justify-center transition-colors duration-200 ${
                  isDark ? 'bg-board-dark' : 'bg-board-light'
                } ${interactive ? 'cursor-pointer' : ''}`}
                style={{ width: 'clamp(28px, 8vw, 72px)' }}
              >
                {highlightLastMove && isHovered && (
                  <div className="absolute inset-0 bg-accent-400/20" />
                )}
                {isSelected && <div className="absolute inset-0 ring-2 ring-inset ring-accent-400" />}
                {showCoordinates && showFile && (
                  <span
                    className={`absolute bottom-0.5 right-1 text-[10px] font-semibold ${
                      isDark ? 'text-board-light' : 'text-board-dark'
                    }`}
                  >
                    {FILES[c]}
                  </span>
                )}
                {showCoordinates && showRank && (
                  <span
                    className={`absolute top-0.5 left-1 text-[10px] font-semibold ${
                      isDark ? 'text-board-light' : 'text-board-dark'
                    }`}
                  >
                    {8 - r}
                  </span>
                )}
                {sq.piece && (
                  <span
                    className={`piece-glyph text-[clamp(20px,5.5vw,52px)] ${
                      sq.piece.color === 'w' ? 'piece-white' : 'piece-black'
                    } drop-shadow-md transition-transform duration-200 ${
                      isHovered && interactive ? 'scale-110' : 'scale-100'
                    }`}
                    style={{ animation: 'piece-enter 0.5s cubic-bezier(0.34,1.56,0.64,1) both' }}
                  >
                    {GLYPHS[sq.piece.color][sq.piece.type]}
                  </span>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

interface AnimatedBoardProps {
  moves?: { from: [number, number]; to: [number, number] }[];
  className?: string;
}

const DEMO_GAME: { from: [number, number]; to: [number, number] }[] = [
  { from: [6, 4], to: [4, 4] },
  { from: [1, 4], to: [3, 4] },
  { from: [7, 6], to: [5, 5] },
  { from: [0, 1], to: [2, 2] },
  { from: [7, 3], to: [3, 7] },
];

export function AnimatedDemoBoard({ moves = DEMO_GAME, className = '' }: AnimatedBoardProps) {
  const [board, setBoard] = useState<Square[][]>(() =>
    STARTING_BOARD.map((row) => row.map((sq) => ({ piece: sq.piece ? { ...sq.piece } : null })))
  );
  const [moveIdx, setMoveIdx] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setBoard((prev) => {
        const next = prev.map((row) => row.map((sq) => ({ piece: sq.piece ? { ...sq.piece } : null })));
        const move = moves[moveIdx % moves.length];
        const piece = next[move.from[0]][move.from[1]].piece;
        if (piece) {
          next[move.from[0]][move.from[1]].piece = null;
          next[move.to[0]][move.to[1]].piece = piece;
        }
        return next;
      });
      setMoveIdx((i) => i + 1);
    }, 1400);
    return () => clearInterval(interval);
  }, [moves, moveIdx]);

  return <ChessBoard board={board} className={className} />;
}
