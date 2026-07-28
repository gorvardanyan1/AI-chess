import { useEffect, useState } from 'react';
import { ChessPiece, type PieceColor, type PieceType } from './ChessPiece';

export type DemoSquare = { piece: { type: PieceType; color: PieceColor } | null };

export const STARTING_BOARD: DemoSquare[][] = (() => {
  const back: PieceType[] = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
  const board: DemoSquare[][] = Array.from({ length: 8 }, () =>
    Array.from({ length: 8 }, () => ({ piece: null as DemoSquare['piece'] }))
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

interface DemoBoardProps {
  board: DemoSquare[][];
  showCoordinates?: boolean;
  className?: string;
}

/** Purely decorative board rendering (no move validation) — used for the
 * homepage hero animation and the famous-games archive previews. */
export function DemoBoard({ board, showCoordinates = true, className = '' }: DemoBoardProps) {
  return (
    <div className={`relative inline-block ${className}`}>
      <div className="grid grid-cols-8 rounded-lg overflow-hidden shadow-2xl ring-1 ring-ink-700/60">
        {board.map((row, r) =>
          row.map((sq, c) => {
            const isDark = (r + c) % 2 === 1;
            const showFile = r === 7;
            const showRank = c === 0;
            return (
              <div
                key={`${r}-${c}`}
                className={`relative aspect-square flex items-center justify-center ${
                  isDark ? 'bg-board-dark' : 'bg-board-light'
                }`}
                style={{ width: 'clamp(28px, 8vw, 72px)' }}
              >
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
                    className="animate-piece-enter"
                    style={{ display: 'inline-flex' }}
                  >
                    <ChessPiece type={sq.piece.type} color={sq.piece.color} size="sm" />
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

interface AnimatedDemoBoardProps {
  className?: string;
}

const DEMO_GAME: { from: [number, number]; to: [number, number] }[] = [
  { from: [6, 4], to: [4, 4] },
  { from: [1, 4], to: [3, 4] },
  { from: [7, 6], to: [5, 5] },
  { from: [0, 1], to: [2, 2] },
  { from: [7, 3], to: [3, 7] },
];

export function AnimatedDemoBoard({ className = '' }: AnimatedDemoBoardProps) {
  const [board, setBoard] = useState<DemoSquare[][]>(() =>
    STARTING_BOARD.map((row) => row.map((sq) => ({ piece: sq.piece ? { ...sq.piece } : null })))
  );
  const [moveIdx, setMoveIdx] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setBoard((prev) => {
        const next = prev.map((row) => row.map((sq) => ({ piece: sq.piece ? { ...sq.piece } : null })));
        const move = DEMO_GAME[moveIdx % DEMO_GAME.length];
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
  }, [moveIdx]);

  return <DemoBoard board={board} className={className} />;
}
