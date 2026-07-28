import { useState } from 'react';
import { Search, Star, Clock, ChevronRight, X, ArrowLeft } from 'lucide-react';
import { ChessBoard, ChessPiece, type Square } from '@/components/ChessBoard';

interface Game {
  id: string;
  title: string;
  white: string;
  black: string;
  year: number;
  opening: string;
  result: string;
  moves: string;
  duration: string;
  rating: number;
  featured: boolean;
  era: string;
  description: string;
  board: Square[][];
}

const EMPTY: Square[][] = Array.from({ length: 8 }, () =>
  Array.from({ length: 8 }, () => ({ piece: null as Square['piece'] }))
);

const GAMES: Game[] = [
  {
    id: 'opera',
    title: 'The Opera Game',
    white: 'Paul Morphy',
    black: 'Duke of Brunswick & Count Isouard',
    year: 1858,
    opening: 'Philidor Defense',
    result: '1-0',
    moves: '17',
    duration: 'Quick',
    rating: 4.9,
    featured: true,
    era: 'Romantic',
    description:
      'Played during an opera in Paris, this game is a textbook demonstration of rapid development and coordination. Morphy sacrifices to expose the king, finishing with a picturesque mate.',
    board: (() => {
      const b = EMPTY.map((r) => r.map((s) => ({ ...s })));
      b[0][4] = { piece: { type: 'k', color: 'b' } };
      b[0][7] = { piece: { type: 'r', color: 'b' } };
      b[1][7] = { piece: { type: 'p', color: 'b' } };
      b[2][5] = { piece: { type: 'p', color: 'b' } };
      b[3][5] = { piece: { type: 'p', color: 'b' } };
      b[4][2] = { piece: { type: 'b', color: 'w' } };
      b[4][4] = { piece: { type: 'p', color: 'w' } };
      b[5][3] = { piece: { type: 'b', color: 'w' } };
      b[5][5] = { piece: { type: 'n', color: 'w' } };
      b[6][3] = { piece: { type: 'p', color: 'w' } };
      b[6][4] = { piece: { type: 'k', color: 'w' } };
      b[7][1] = { piece: { type: 'q', color: 'w' } };
      b[7][3] = { piece: { type: 'q', color: 'w' } };
      return b;
    })(),
  },
  {
    id: 'immortal',
    title: 'The Immortal Game',
    white: 'Adolf Anderssen',
    black: 'Lionel Kieseritzky',
    year: 1851,
    opening: 'King\'s Gambit',
    result: '1-0',
    moves: '20',
    duration: 'Classic',
    rating: 4.8,
    featured: true,
    era: 'Romantic',
    description:
      'Anderssen gave up both rooks, a bishop, and his queen — then checkmated with three minor pieces. One of the most celebrated combinations ever played.',
    board: (() => {
      const b = EMPTY.map((r) => r.map((s) => ({ ...s })));
      b[0][4] = { piece: { type: 'k', color: 'b' } };
      b[1][4] = { piece: { type: 'p', color: 'b' } };
      b[2][2] = { piece: { type: 'p', color: 'b' } };
      b[2][4] = { piece: { type: 'p', color: 'b' } };
      b[3][3] = { piece: { type: 'n', color: 'b' } };
      b[4][2] = { piece: { type: 'b', color: 'w' } };
      b[4][5] = { piece: { type: 'r', color: 'w' } };
      b[5][6] = { piece: { type: 'b', color: 'w' } };
      b[6][3] = { piece: { type: 'p', color: 'w' } };
      b[6][4] = { piece: { type: 'k', color: 'w' } };
      b[7][3] = { piece: { type: 'r', color: 'w' } };
      return b;
    })(),
  },
  {
    id: 'evergreen',
    title: 'The Evergreen Game',
    white: 'Adolf Anderssen',
    black: 'Jean Dufresne',
    year: 1852,
    opening: 'Evans Gambit',
    result: '1-0',
    moves: '24',
    duration: 'Classic',
    rating: 4.7,
    featured: false,
    era: 'Romantic',
    description:
      'A sparkling attacking game culminating in a mate combination Steinitz called "evergreen." A model of king-hunt aggression.',
    board: (() => {
      const b = EMPTY.map((r) => r.map((s) => ({ ...s })));
      b[0][4] = { piece: { type: 'k', color: 'b' } };
      b[0][6] = { piece: { type: 'r', color: 'b' } };
      b[1][4] = { piece: { type: 'p', color: 'b' } };
      b[2][4] = { piece: { type: 'p', color: 'b' } };
      b[3][5] = { piece: { type: 'n', color: 'w' } };
      b[4][3] = { piece: { type: 'b', color: 'w' } };
      b[5][4] = { piece: { type: 'q', color: 'w' } };
      b[6][3] = { piece: { type: 'p', color: 'w' } };
      b[6][4] = { piece: { type: 'k', color: 'w' } };
      b[7][3] = { piece: { type: 'r', color: 'w' } };
      return b;
    })(),
  },
  {
    id: 'kasparov-topal',
    title: 'Kasparov vs Topalov',
    white: 'Garry Kasparov',
    black: 'Veselin Topalov',
    year: 1999,
    opening: 'Pirc Defense',
    result: '1-0',
    moves: '44',
    duration: 'Long',
    rating: 4.9,
    featured: true,
    era: 'Modern',
    description:
      'Kasparov hunted the king across the board in a rook sacrifice of breathtaking depth. Widely considered one of the greatest games ever.',
    board: (() => {
      const b = EMPTY.map((r) => r.map((s) => ({ ...s })));
      b[1][7] = { piece: { type: 'k', color: 'b' } };
      b[2][5] = { piece: { type: 'p', color: 'b' } };
      b[3][2] = { piece: { type: 'r', color: 'w' } };
      b[4][4] = { piece: { type: 'p', color: 'w' } };
      b[4][6] = { piece: { type: 'p', color: 'b' } };
      b[5][1] = { piece: { type: 'q', color: 'w' } };
      b[6][4] = { piece: { type: 'k', color: 'w' } };
      b[7][3] = { piece: { type: 'r', color: 'w' } };
      return b;
    })(),
  },
  {
    id: 'fischer-spassky',
    title: 'Game of the Century',
    white: 'Donald Byrne',
    black: 'Bobby Fischer',
    year: 1956,
    opening: 'Grünfeld Defense',
    result: '0-1',
    moves: '41',
    duration: 'Long',
    rating: 4.8,
    featured: false,
    era: 'Modern',
    description:
      'Thirteen-year-old Fischer sacrificed his queen for long-term positional compensation and ground out a masterpiece. The game that announced a genius.',
    board: (() => {
      const b = EMPTY.map((r) => r.map((s) => ({ ...s })));
      b[0][4] = { piece: { type: 'k', color: 'w' } };
      b[1][4] = { piece: { type: 'p', color: 'w' } };
      b[2][3] = { piece: { type: 'b', color: 'b' } };
      b[3][2] = { piece: { type: 'p', color: 'b' } };
      b[4][5] = { piece: { type: 'r', color: 'b' } };
      b[5][4] = { piece: { type: 'k', color: 'b' } };
      b[6][3] = { piece: { type: 'p', color: 'b' } };
      b[7][3] = { piece: { type: 'r', color: 'b' } };
      return b;
    })(),
  },
  {
    id: 'carlsen-anand',
    title: 'Carlsen vs Anand',
    white: 'Magnus Carlsen',
    black: 'Viswanathan Anand',
    year: 2013,
    opening: 'Berlin Defense',
    result: '1-0',
    moves: '57',
    duration: 'Long',
    rating: 4.6,
    featured: false,
    era: 'Modern',
    description:
      'Game 5 of the World Championship. Carlsen ground down the endgame with patient technique, a hallmark of his style.',
    board: (() => {
      const b = EMPTY.map((r) => r.map((s) => ({ ...s })));
      b[1][5] = { piece: { type: 'k', color: 'b' } };
      b[2][4] = { piece: { type: 'p', color: 'b' } };
      b[3][3] = { piece: { type: 'p', color: 'w' } };
      b[4][2] = { piece: { type: 'r', color: 'w' } };
      b[5][5] = { piece: { type: 'k', color: 'w' } };
      b[6][4] = { piece: { type: 'p', color: 'w' } };
      return b;
    })(),
  },
];

const ERAS = ['All', 'Romantic', 'Modern'];

export function GamesPage() {
  const [query, setQuery] = useState('');
  const [era, setEra] = useState('All');
  const [selected, setSelected] = useState<Game | null>(null);

  const filtered = GAMES.filter((g) => {
    const matchEra = era === 'All' || g.era === era;
    const q = query.toLowerCase();
    const matchQuery =
      !q ||
      g.title.toLowerCase().includes(q) ||
      g.white.toLowerCase().includes(q) ||
      g.black.toLowerCase().includes(q) ||
      g.opening.toLowerCase().includes(q);
    return matchEra && matchQuery;
  });

  return (
    <div className="pt-24 pb-20 px-5 sm:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <p
            className="text-xs uppercase tracking-[0.3em] text-accent-400 mb-3 animate-fade-up"
          >
            The Archive
          </p>
          <h1
            className="font-serif text-5xl sm:text-6xl font-semibold text-ink-50 text-balance animate-fade-up"
            style={{ animationDelay: '0.1s' }}
          >
            Legendary Games
          </h1>
          <p
            className="mt-4 text-ink-300 max-w-xl mx-auto animate-fade-up"
            style={{ animationDelay: '0.2s' }}
          >
            Revisit the encounters that shaped chess history. Each one a lesson in beauty and will.
          </p>
        </div>

        {/* Controls */}
        <div
          className="flex flex-col sm:flex-row gap-4 mb-10 animate-fade-up"
          style={{ animationDelay: '0.3s' }}
        >
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by player, opening, or title..."
              className="w-full glass rounded-full pl-11 pr-4 py-3 text-sm text-ink-100 placeholder:text-ink-500 focus:outline-none focus:border-accent-400/60 transition-colors"
            />
          </div>
          <div className="flex gap-2">
            {ERAS.map((e) => (
              <button
                key={e}
                onClick={() => setEra(e)}
                className={`px-5 py-3 rounded-full text-sm font-medium transition-all duration-300 ${
                  era === e
                    ? 'bg-accent-400 text-ink-950'
                    : 'glass text-ink-300 hover:text-ink-100'
                }`}
              >
                {e}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((g, i) => (
            <button
              key={g.id}
              onClick={() => setSelected(g)}
              className="group text-left glass-card rounded-2xl overflow-hidden hover:border-accent-400/40 transition-all duration-400 hover:-translate-y-1 animate-fade-up"
              style={{ animationDelay: `${0.1 + i * 0.07}s` }}
            >
              {/* Board preview */}
              <div className="relative h-52 bg-gradient-to-br from-ink-800/40 to-ink-900/60 flex items-center justify-center overflow-hidden">
                <div className="absolute inset-0 bg-accent-500/5 group-hover:bg-accent-500/10 transition-colors duration-500" />
                <div className="scale-90 opacity-90 group-hover:scale-95 group-hover:opacity-100 transition-all duration-500">
                  <ChessBoard board={g.board} showCoordinates={false} />
                </div>
                {g.featured && (
                  <div className="absolute top-3 left-3 flex items-center gap-1 px-2.5 py-1 rounded-full bg-accent-400/90 text-ink-950 text-[10px] font-semibold uppercase tracking-wider">
                    <Star className="w-3 h-3 fill-ink-950" />
                    Featured
                  </div>
                )}
                <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full glass text-[10px] font-semibold uppercase tracking-wider text-ink-300">
                  {g.era}
                </div>
              </div>

              {/* Body */}
              <div className="p-5">
                <h3 className="font-serif text-xl font-semibold text-ink-50 group-hover:text-accent-300 transition-colors duration-300">
                  {g.title}
                </h3>
                <p className="text-sm text-ink-400 mt-1">
                  {g.white} vs {g.black}
                </p>
                <div className="flex items-center gap-3 mt-4 text-xs text-ink-400">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {g.moves} moves
                  </span>
                  <span className="w-1 h-1 rounded-full bg-ink-600" />
                  <span>{g.opening}</span>
                  <span className="w-1 h-1 rounded-full bg-ink-600" />
                  <span>{g.year}</span>
                </div>
                <div className="flex items-center justify-between mt-4 pt-4 border-t border-ink-800/60">
                  <span className="flex items-center gap-1 text-accent-400">
                    <Star className="w-4 h-4 fill-accent-400" />
                    <span className="text-sm font-semibold">{g.rating}</span>
                  </span>
                  <span className="flex items-center gap-1 text-sm text-ink-300 group-hover:text-accent-300 transition-colors">
                    View
                    <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>

        {filtered.length === 0 && (
          <div className="text-center py-20 text-ink-400">
            No games match your search.
          </div>
        )}
      </div>

      {/* Detail modal */}
      {selected && <GameDetail game={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

function GameDetail({ game, onClose }: { game: Game; onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 animate-fade-in"
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-ink-950/80 backdrop-blur-sm" />
      <div
        className="relative glass-card rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-5 right-5 z-10 w-9 h-9 rounded-full glass flex items-center justify-center text-ink-300 hover:text-ink-50 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid md:grid-cols-2 gap-0">
          {/* Board side */}
          <div className="p-8 flex flex-col items-center justify-center bg-gradient-to-br from-ink-800/40 to-ink-900/60">
            <div className="relative">
              <div className="absolute -inset-4 bg-accent-500/15 blur-2xl rounded-full" />
              <div className="relative p-3 rounded-2xl bg-gradient-to-br from-ink-800 to-ink-900 shadow-2xl ring-1 ring-ink-700/50">
                <ChessBoard board={game.board} showCoordinates />
              </div>
            </div>
            <div className="flex items-center gap-3 mt-6">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full glass">
                <ChessPiece type="k" color="w" size="sm" />
                <span className="text-sm text-ink-200">{game.white.split(' ').slice(-1)}</span>
              </div>
              <span className="font-serif text-lg text-accent-400">{game.result}</span>
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full glass">
                <span className="text-sm text-ink-200">{game.black.split(' ').slice(-1)}</span>
                <ChessPiece type="k" color="b" size="sm" />
              </div>
            </div>
          </div>

          {/* Info side */}
          <div className="p-8 md:p-10">
            <div className="flex items-center gap-2 mb-3">
              <button
                onClick={onClose}
                className="text-ink-400 hover:text-ink-100 transition-colors flex items-center gap-1 text-sm"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
            </div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-1 rounded-full bg-accent-500/15 text-accent-300 text-[10px] font-semibold uppercase tracking-wider">
                {game.era} Era
              </span>
              <span className="px-2.5 py-1 rounded-full glass text-ink-300 text-[10px] font-semibold uppercase tracking-wider">
                {game.opening}
              </span>
            </div>
            <h2 className="font-serif text-3xl font-semibold text-ink-50">{game.title}</h2>
            <p className="text-ink-400 mt-1">
              {game.white} vs {game.black} · {game.year}
            </p>

            <div className="grid grid-cols-3 gap-3 mt-6">
              {[
                { label: 'Moves', value: game.moves },
                { label: 'Result', value: game.result },
                { label: 'Rating', value: `★ ${game.rating}` },
              ].map((s) => (
                <div key={s.label} className="glass rounded-xl p-3 text-center">
                  <div className="font-serif text-xl font-semibold text-accent-300">{s.value}</div>
                  <div className="text-[10px] text-ink-400 uppercase tracking-wider mt-0.5">
                    {s.label}
                  </div>
                </div>
              ))}
            </div>

            <h3 className="text-xs uppercase tracking-[0.2em] text-ink-400 mt-7 mb-2">
              About this game
            </h3>
            <p className="text-ink-300 leading-relaxed">{game.description}</p>

            <button className="btn-gold w-full mt-7 py-3 inline-flex items-center justify-center gap-2">
              Replay Move by Move
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
