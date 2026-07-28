// chess.js piece codes: p n b r q k (lowercase, color separate)
const WHITE_GLYPHS: Record<string, string> = {
  p: '♙',
  n: '♘',
  b: '♗',
  r: '♖',
  q: '♕',
  k: '♔',
};

const BLACK_GLYPHS: Record<string, string> = {
  p: '♟',
  n: '♞',
  b: '♝',
  r: '♜',
  q: '♛',
  k: '♚',
};

export function pieceGlyph(type: string, color: 'w' | 'b'): string {
  const table = color === 'w' ? WHITE_GLYPHS : BLACK_GLYPHS;
  return table[type] ?? '';
}
