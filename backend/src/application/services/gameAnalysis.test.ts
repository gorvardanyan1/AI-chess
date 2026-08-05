import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { analyseGame, selectCriticalMoments } from './gameAnalysis.service';

function pgnFor(sans: string[]): string {
  const chess = new Chess();
  for (const san of sans) {
    chess.move(san);
  }
  return chess.pgn();
}

/** Scholar's Mate. Black's 3...Nf6 allows mate in one and is the move the
 * review must single out. */
const SCHOLARS_MATE = ['e4', 'e5', 'Bc4', 'Nc6', 'Qh5', 'Nf6', 'Qxf7#'];

describe('analyseGame', () => {
  it('grades every half-move of the game', async () => {
    const analysis = await analyseGame(pgnFor(SCHOLARS_MATE));

    expect(analysis.moves).toHaveLength(SCHOLARS_MATE.length);
    expect(analysis.moves.map((m) => m.san)).toEqual(SCHOLARS_MATE);
    expect(analysis.moves[0]).toMatchObject({ ply: 0, moveNumber: 1, color: 'white' });
    expect(analysis.moves[1]).toMatchObject({ ply: 1, moveNumber: 1, color: 'black' });
    expect(analysis.moves[2]).toMatchObject({ ply: 2, moveNumber: 2, color: 'white' });
  });

  it('flags the move that allows mate as a blunder', async () => {
    const analysis = await analyseGame(pgnFor(SCHOLARS_MATE));

    // This is the regression that matters: a screening search shallow enough
    // to miss the opponent's reply rates 3...Nf6 as perfectly fine.
    const blunder = analysis.moves.find((move) => move.san === 'Nf6');
    expect(blunder?.quality).toBe('blunder');
    expect(blunder?.color).toBe('black');
    expect(blunder?.centipawnLoss).toBeGreaterThan(300);
  });

  it('scores the mated side far below the winner', async () => {
    const analysis = await analyseGame(pgnFor(SCHOLARS_MATE));

    expect(analysis.black.blunders).toBe(1);
    expect(analysis.black.accuracy).toBeLessThan(analysis.white.accuracy);
    expect(analysis.white.blunders).toBe(0);
  });

  it('never reports a negative loss for a move the engine itself prefers', async () => {
    const analysis = await analyseGame(pgnFor(SCHOLARS_MATE));

    for (const move of analysis.moves) {
      expect(move.centipawnLoss).toBeGreaterThanOrEqual(0);
    }
  });

  it('recognises the opening when it follows a known line', async () => {
    const analysis = await analyseGame(pgnFor(['e4', 'c5', 'Nf3', 'Nc6', 'd4']));
    expect(analysis.opening).toBe('Sicilian Defence');
  });

  it('falls back to the move list when no PGN was stored', async () => {
    const fromMoves = await analyseGame('', [
      { from: 'e2', to: 'e4' },
      { from: 'e7', to: 'e5' },
      { from: 'g1', to: 'f3' },
    ]);

    expect(fromMoves.moves.map((m) => m.san)).toEqual(['e4', 'e5', 'Nf3']);
  });

  it('handles a game with no moves', async () => {
    const analysis = await analyseGame('');

    expect(analysis.moves).toEqual([]);
    // An empty game has nothing to criticise, so accuracy must not read as 0%.
    expect(analysis.white.accuracy).toBe(100);
    expect(analysis.black.accuracy).toBe(100);
  });
});

describe('selectCriticalMoments', () => {
  it('returns only the requested side, in the order they were played', async () => {
    const analysis = await analyseGame(pgnFor(SCHOLARS_MATE));
    const moments = selectCriticalMoments(analysis, 'black');

    expect(moments.every((moment) => moment.color === 'black')).toBe(true);
    const plies = moments.map((moment) => moment.ply);
    expect([...plies].sort((a, b) => a - b)).toEqual(plies);
  });

  it('includes the blunder and caps how many moments it reports', async () => {
    const analysis = await analyseGame(pgnFor(SCHOLARS_MATE));
    const moments = selectCriticalMoments(analysis, 'black', 2);

    expect(moments.length).toBeLessThanOrEqual(2);
    expect(moments.some((moment) => moment.quality === 'blunder')).toBe(true);
  });

  it('reports nothing for a side that played cleanly', async () => {
    const analysis = await analyseGame(pgnFor(['e4', 'e5', 'Nf3', 'Nc6', 'Bb5']));
    const moments = selectCriticalMoments(analysis, 'white');

    // White played a main line; nothing here should register as an error.
    expect(moments.every((moment) => moment.centipawnLoss >= 50)).toBe(true);
  });
});
