import { describe, expect, it } from 'vitest';
import { Chess, type Square } from 'chess.js';
import { assignPieceIdentities, type PlacedPiece } from './pieceIdentity';

function idAt(pieces: PlacedPiece[], square: string): string | undefined {
  return pieces.find((p) => p.square === square)?.id;
}

describe('assignPieceIdentities', () => {
  it('gives every piece on the starting board a unique identity', () => {
    const chess = new Chess();
    const pieces = assignPieceIdentities(chess, []);

    expect(pieces).toHaveLength(32);
    expect(new Set(pieces.map((p) => p.id)).size).toBe(32);
  });

  it('keeps a piece its identity when it moves, so the mesh can glide', () => {
    const chess = new Chess();
    const before = assignPieceIdentities(chess, []);
    const pawnId = idAt(before, 'e2');

    chess.move('e4');
    const after = assignPieceIdentities(chess, before);

    expect(idAt(after, 'e4')).toBe(pawnId);
    expect(idAt(after, 'e2')).toBeUndefined();
  });

  it('leaves untouched pieces on their original identities', () => {
    const chess = new Chess();
    const before = assignPieceIdentities(chess, []);
    chess.move('e4');
    const after = assignPieceIdentities(chess, before);

    for (const square of ['a1', 'd8', 'h7', 'b2'] as Square[]) {
      expect(idAt(after, square)).toBe(idAt(before, square));
    }
  });

  it('retires the captured piece and moves the capturer onto its square', () => {
    const chess = new Chess();
    chess.move('e4');
    chess.move('d5');
    const before = assignPieceIdentities(chess, []);

    const capturerId = idAt(before, 'e4');
    const victimId = idAt(before, 'd5');

    chess.move('exd5');
    const after = assignPieceIdentities(chess, before);

    // The capturing pawn keeps its identity and is now on d5...
    expect(idAt(after, 'd5')).toBe(capturerId);
    // ...and the captured pawn is gone entirely rather than being recoloured.
    expect(after.some((p) => p.id === victimId)).toBe(false);
    expect(after).toHaveLength(31);
  });

  it('moves both king and rook independently when castling', () => {
    const chess = new Chess();
    for (const move of ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5']) chess.move(move);
    const before = assignPieceIdentities(chess, []);

    const kingId = idAt(before, 'e1');
    const rookId = idAt(before, 'h1');

    chess.move('O-O');
    const after = assignPieceIdentities(chess, before);

    expect(idAt(after, 'g1')).toBe(kingId);
    expect(idAt(after, 'f1')).toBe(rookId);
  });

  it('gives a promoted piece a new identity rather than reusing the pawn', () => {
    const chess = new Chess('4k3/P7/8/8/8/8/8/4K3 w - - 0 1');
    const before = assignPieceIdentities(chess, []);
    const pawnId = idAt(before, 'a7');

    chess.move('a8=Q');
    const after = assignPieceIdentities(chess, before);

    const promoted = after.find((p) => p.square === 'a8');
    expect(promoted?.type).toBe('q');
    expect(promoted?.id).not.toBe(pawnId);
    expect(after.some((p) => p.id === pawnId)).toBe(false);
  });

  it('keeps identities stable when the same position is reprocessed', () => {
    const chess = new Chess();
    const first = assignPieceIdentities(chess, []);
    const second = assignPieceIdentities(chess, first);

    expect(second.map((p) => p.id).sort()).toEqual(first.map((p) => p.id).sort());
  });

  it('tracks the correct rook when two of the same piece are in play', () => {
    const chess = new Chess('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
    const before = assignPieceIdentities(chess, []);
    const aRookId = idAt(before, 'a1');
    const hRookId = idAt(before, 'h1');

    chess.move('Rd1');
    const after = assignPieceIdentities(chess, before);

    // d1 is nearer a1 than h1, so the a-rook is the one that travelled.
    expect(idAt(after, 'd1')).toBe(aRookId);
    expect(idAt(after, 'h1')).toBe(hRookId);
  });

  it('handles en passant, removing the captured pawn from its own square', () => {
    const chess = new Chess('4k3/8/8/8/4p3/8/3P4/4K3 w - - 0 1');
    chess.move('d4');
    const before = assignPieceIdentities(chess, []);
    const victimId = idAt(before, 'd4');
    const capturerId = idAt(before, 'e4');

    chess.move('exd3');
    const after = assignPieceIdentities(chess, before);

    expect(idAt(after, 'd3')).toBe(capturerId);
    expect(after.some((p) => p.id === victimId)).toBe(false);
  });
});
