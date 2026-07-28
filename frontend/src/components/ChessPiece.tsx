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
