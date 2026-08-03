import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { boardToFen, fenToBoard, START_FEN, EMPTY_FEN } from './boardEditorFen';

describe('fenToBoard / boardToFen', () => {
  it('round-trips the starting position without losing a piece', () => {
    const board = fenToBoard(START_FEN);
    expect(Object.keys(board)).toHaveLength(32);
    expect(boardToFen(board, 'w')).toBe(START_FEN.replace('KQkq', '-'));
  });

  it('round-trips a sparse endgame position', () => {
    const fen = '6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1';
    const board = fenToBoard(fen);

    expect(board.g8).toEqual({ type: 'k', color: 'b' });
    expect(board.a1).toEqual({ type: 'r', color: 'w' });
    expect(board.e1).toEqual({ type: 'k', color: 'w' });
    expect(boardToFen(board, 'w')).toBe(fen);
  });

  it('reads an empty board as no pieces and writes it back', () => {
    const board = fenToBoard(EMPTY_FEN);
    expect(Object.keys(board)).toHaveLength(0);
    expect(boardToFen(board, 'w')).toBe(EMPTY_FEN);
  });

  it('preserves the side to move', () => {
    const board = fenToBoard(START_FEN);
    expect(boardToFen(board, 'b').split(' ')[1]).toBe('b');
    expect(boardToFen(board, 'w').split(' ')[1]).toBe('w');
  });

  it('emits a FEN the rules engine accepts', () => {
    const board = fenToBoard('6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1');
    // Moving the rook a1 -> a8 should be legal in the regenerated position.
    const chess = new Chess(boardToFen(board, 'w'));
    expect(chess.move({ from: 'a1', to: 'a8' })).toBeTruthy();
  });

  it('collapses consecutive empty squares into digits correctly', () => {
    // A single piece on h1 leaves seven empty files before it.
    const board = fenToBoard('8/8/8/8/8/8/8/7R w - - 0 1');
    expect(boardToFen(board, 'w')).toBe('8/8/8/8/8/8/8/7R w - - 0 1');
  });
});
