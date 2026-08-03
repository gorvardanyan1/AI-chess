import type { Chess, Color, PieceSymbol, Square } from 'chess.js';

export interface PlacedPiece {
  /** Stable across moves, so React keeps one mesh per physical piece. */
  id: string;
  square: Square;
  type: PieceSymbol;
  color: Color;
}

/**
 * Assigns each piece on the board a stable identity across positions.
 *
 * React needs a key that follows a *physical piece*, not a square. Keying by
 * square makes a capture reuse the victim's mesh (the captured piece appears to
 * change colour in place); keying by square+colour+type instead remounts on
 * every move, losing the glide. So identities are carried forward explicitly:
 * a piece that kept its square keeps its id, and the rest are matched to the
 * nearest same-colour, same-type piece from the previous position — which is
 * exactly the one that moved.
 *
 * Castling moves two pieces at once and is handled by the same nearest-match
 * step, so the king and rook each glide to their own destination.
 */
export function assignPieceIdentities(chess: Chess, previous: PlacedPiece[]): PlacedPiece[] {
  const current: Omit<PlacedPiece, 'id'>[] = [];
  for (const row of chess.board()) {
    for (const sq of row) {
      if (sq) current.push({ square: sq.square, type: sq.type, color: sq.color });
    }
  }

  const unclaimed = new Map<string, PlacedPiece>();
  for (const piece of previous) unclaimed.set(piece.id, piece);

  const result: (PlacedPiece | null)[] = current.map(() => null);

  // Pass 1: anything that did not move keeps its identity outright.
  current.forEach((piece, i) => {
    for (const [id, old] of unclaimed) {
      if (old.square === piece.square && old.color === piece.color && old.type === piece.type) {
        result[i] = { ...piece, id };
        unclaimed.delete(id);
        break;
      }
    }
  });

  // Pass 2: whatever is left moved. Match each to the closest previous piece of
  // the same colour and type; for a normal position only one candidate exists,
  // and where several do (two rooks, promoted pieces) the closest is the one
  // that actually travelled.
  current.forEach((piece, i) => {
    if (result[i]) return;

    let bestId: string | null = null;
    let bestDistance = Infinity;

    for (const [id, old] of unclaimed) {
      if (old.color !== piece.color || old.type !== piece.type) continue;
      const distance = squareDistance(old.square, piece.square);
      if (distance < bestDistance) {
        bestDistance = distance;
        bestId = id;
      }
    }

    if (bestId) {
      result[i] = { ...piece, id: bestId };
      unclaimed.delete(bestId);
    }
  });

  // Pass 3: anything still unmatched is genuinely new — a promoted piece, or the
  // first render. Give it a fresh identity so it appears on its square.
  let fresh = 0;
  return current.map((piece, i) => {
    const matched = result[i];
    if (matched) return matched;
    return { ...piece, id: `${piece.color}${piece.type}-${piece.square}-${fresh++}` };
  });
}

function squareDistance(a: Square, b: Square): number {
  const dx = a.charCodeAt(0) - b.charCodeAt(0);
  const dy = Number(a[1]) - Number(b[1]);
  return Math.hypot(dx, dy);
}
