import { useEffect, useState } from 'react';

export type BoardView = '2d' | '3d';

const STORAGE_KEY = 'chess.boardView';

/**
 * Only an exact '3d' is honoured — anything else, including a value edited by
 * hand, falls back to 2D. The stored preference is never interpolated anywhere,
 * so a tampered value can do no more than pick the other view.
 */
function readStored(): BoardView {
  try {
    return localStorage.getItem(STORAGE_KEY) === '3d' ? '3d' : '2d';
  } catch {
    // Private-mode browsers can throw on localStorage access; 2D is a safe default.
    return '2d';
  }
}

/** The player's board-view preference, persisted across games and reloads. */
export function useBoardView(): [BoardView, (view: BoardView) => void] {
  const [view, setView] = useState<BoardView>(readStored);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, view);
    } catch {
      // Preference is non-essential — losing it must never break the game.
    }
  }, [view]);

  return [view, setView];
}
