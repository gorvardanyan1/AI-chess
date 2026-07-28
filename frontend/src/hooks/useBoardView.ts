import { useCallback, useEffect, useState } from 'react';

export type BoardView = '2d' | '3d';

const STORAGE_KEY = 'chess.boardView';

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

  const update = useCallback((next: BoardView) => setView(next), []);

  return [view, update];
}
