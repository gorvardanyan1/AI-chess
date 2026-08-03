import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Canvas, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { OrbitControls } from '@react-three/drei';
import { Chess, Square } from 'chess.js';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { Board3D } from './three/Board3D';
import { Piece3D } from './three/Piece3D';
import { squareToWorld } from './three/boardCoords';
import { assignPieceIdentities, type PlacedPiece } from './three/pieceIdentity';
import { pieceGlyph } from './pieceGlyphs';

interface ChessBoard3DProps {
  fen: string;
  orientation: 'white' | 'black';
  interactive: boolean;
  lastMove?: { from: string; to: string };
  onMove: (from: string, to: string, promotion?: string) => void;
}

/** Where the camera sits for each side — behind and above that player's back rank. */
const CAMERA_DISTANCE = 8.2;
const CAMERA_HEIGHT = 8.8;

/**
 * The camera looks slightly *below* the board plane, which lifts the board up
 * into the centre of a square viewport — aiming at or above the plane leaves a
 * band of empty space along the top edge.
 */
const ORBIT_TARGET_Y = -0.5;

/**
 * Gives the pieces their soft reflective sheen without drei's <Environment>,
 * which downloads an HDR map from a CDN — a remote dependency that leaves the
 * board blank whenever the fetch fails. This bakes an equivalent warm studio
 * gradient on the GPU at mount instead, so the scene is fully self-contained.
 */
function StudioEnvironment() {
  const { gl, scene } = useThree();

  useEffect(() => {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    // Kept warm and fairly dark: a neutral grey here reflects into the light
    // squares and drains them of the board's cream tone.
    const gradient = ctx.createLinearGradient(0, 0, 0, size);
    gradient.addColorStop(0, '#ffe9bd');
    gradient.addColorStop(0.5, '#6b5a42');
    gradient.addColorStop(1, '#1b160f');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);

    const texture = new THREE.CanvasTexture(canvas);
    texture.mapping = THREE.EquirectangularReflectionMapping;
    texture.colorSpace = THREE.SRGBColorSpace;

    const pmrem = new THREE.PMREMGenerator(gl);
    const envMap = pmrem.fromEquirectangular(texture).texture;
    scene.environment = envMap;

    texture.dispose();
    pmrem.dispose();

    return () => {
      scene.environment = null;
      envMap.dispose();
    };
  }, [gl, scene]);

  return null;
}

export function ChessBoard3D({ fen, orientation, interactive, lastMove, onMove }: ChessBoard3DProps) {
  const { t } = useTranslation();
  const [selected, setSelected] = useState<Square | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{ from: Square; to: Square } | null>(null);
  const controls = useRef<OrbitControlsImpl>(null);

  const chess = useMemo(() => new Chess(fen), [fen]);

  const legalTargets = useMemo(() => {
    if (!selected) return new Set<string>();
    return new Set(chess.moves({ square: selected, verbose: true }).map((m) => m.to));
  }, [chess, selected]);

  // A move by either player invalidates any in-flight interaction. The pending
  // promotion has to be cleared alongside the selection: if the position changes
  // while the dialog is open (opponent moved, game ended, a rematch reset the
  // board), choosing a piece would submit a move for a position that no longer
  // exists — and the dialog would keep blocking input until the board unmounted.
  useEffect(() => {
    setSelected(null);
    setPendingPromotion(null);
  }, [fen]);

  const inCheckSquare = useMemo(() => {
    if (!chess.isCheck()) return null;
    const turn = chess.turn();
    for (const row of chess.board()) {
      for (const sq of row) {
        if (sq && sq.type === 'k' && sq.color === turn) return sq.square;
      }
    }
    return null;
  }, [chess]);

  /**
   * Each piece carries a stable id across positions so React keeps one mesh per
   * physical piece — that is what lets a piece glide to its new square while a
   * captured one is removed outright instead of being recoloured in place.
   *
   * Identities are derived during render and cached against the position they
   * were computed for. A ref written from useMemo would be corrupted by
   * StrictMode's double invocation, so the cache is only committed once the
   * value for a new `fen` has actually been produced, and re-renders at the
   * same position reuse it untouched.
   */
  const identityCache = useRef<{ fen: string; pieces: PlacedPiece[] } | null>(null);

  let pieces: PlacedPiece[];
  if (identityCache.current?.fen === fen) {
    pieces = identityCache.current.pieces;
  } else {
    pieces = assignPieceIdentities(chess, identityCache.current?.pieces ?? []);
    identityCache.current = { fen, pieces };
  }

  function handleSquareClick(square: Square) {
    if (!interactive || pendingPromotion) return;

    const piece = chess.get(square);

    if (selected === square) {
      setSelected(null);
      return;
    }

    if (selected && legalTargets.has(square)) {
      // Ask chess.js whether this move promotes rather than inferring it from the
      // destination rank — that keeps the rule in one place and stays correct for
      // en-passant, and for pieces other than pawns reaching the back rank.
      const isPromotion = chess
        .moves({ square: selected, verbose: true })
        .some((m) => m.to === square && !!m.promotion);

      if (isPromotion) {
        setPendingPromotion({ from: selected, to: square });
      } else {
        onMove(selected, square);
      }
      setSelected(null);
      return;
    }

    if (piece && piece.color === chess.turn()) {
      setSelected(square);
    } else {
      setSelected(null);
    }
  }

  function choosePromotion(piece: 'q' | 'r' | 'b' | 'n') {
    if (!pendingPromotion) return;
    const { from, to } = pendingPromotion;
    // Clear first: the dialog must close exactly once even if onMove throws or
    // the parent re-renders synchronously, otherwise a second click could send
    // the same promotion twice.
    setPendingPromotion(null);
    onMove(from, to, piece);
  }

  const cameraZ = orientation === 'white' ? CAMERA_DISTANCE : -CAMERA_DISTANCE;

  // Swapping sides (or joining as black) must move the camera behind the right
  // back rank; OrbitControls owns the camera after mount, so we drive it here.
  useEffect(() => {
    const c = controls.current;
    if (!c) return;
    c.object.position.set(0, CAMERA_HEIGHT, cameraZ);
    c.target.set(0, ORBIT_TARGET_Y, 0);
    c.update();
  }, [cameraZ]);

  return (
    <div className="relative">
      <div
        className="rounded-lg overflow-hidden ring-1 ring-ink-700/60 shadow-2xl bg-gradient-to-b from-ink-900 to-ink-950"
        style={{ width: 'clamp(280px, 74vw, 620px)', aspectRatio: '1 / 1' }}
      >
        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{ position: [0, CAMERA_HEIGHT, cameraZ], fov: 46 }}
          gl={{ antialias: true, alpha: false }}
          // Filmic tone mapping rolls off the highlights instead of clipping
          // them, which is what keeps the turned surfaces reading as shaped.
          onCreated={({ gl }) => {
            gl.toneMapping = THREE.ACESFilmicToneMapping;
            gl.toneMappingExposure = 1.15;
          }}
        >
          <color attach="background" args={['#14120e']} />
          <fog attach="fog" args={['#14120e', 22, 40]} />

          <Suspense fallback={null}>
            <ambientLight intensity={0.32} />
            <directionalLight
              position={[5, 11, 6]}
              intensity={1.9}
              castShadow
              shadow-mapSize-width={2048}
              shadow-mapSize-height={2048}
              shadow-camera-left={-8}
              shadow-camera-right={8}
              shadow-camera-top={8}
              shadow-camera-bottom={-8}
              shadow-bias={-0.0008}
            />
            <directionalLight position={[-6, 7, -5]} intensity={0.6} color="#ffd97f" />
            <pointLight position={[0, 6, 0]} intensity={7} distance={20} color="#f5a623" />

            <Board3D
              orientation={orientation}
              legalTargets={legalTargets}
              selected={selected}
              lastMove={lastMove}
              interactive={interactive}
              onSquareClick={handleSquareClick}
            />

            {pieces.map((piece) => {
              const [x, z] = squareToWorld(piece.square);
              return (
                <Piece3D
                  key={piece.id}
                  type={piece.type}
                  color={piece.color}
                  position={[x, z]}
                  selected={selected === piece.square}
                  inCheck={inCheckSquare === piece.square}
                  interactive={interactive}
                  onSelect={() => handleSquareClick(piece.square)}
                />
              );
            })}

            {/* No ContactShadows here: its shadow plane would sit level with the
                square tops and grey out the light squares. The directional light
                already casts real shadows from the pieces onto the board. */}
            <StudioEnvironment />
          </Suspense>

          <OrbitControls
            ref={controls}
            target={[0, ORBIT_TARGET_Y, 0]}
            enablePan={false}
            minDistance={7}
            maxDistance={18}
            // Keep the camera above the board — dipping under it shows the
            // underside of the squares and loses the game entirely.
            minPolarAngle={0.15}
            maxPolarAngle={Math.PI / 2.35}
            enableDamping
            dampingFactor={0.08}
          />
        </Canvas>
      </div>

      <p className="mt-2 text-center text-[11px] text-ink-500">{t('play.orbitHint')}</p>

      {pendingPromotion && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-ink-950/70 backdrop-blur-sm rounded-lg animate-fade-in">
          <div className="glass-card rounded-2xl p-6 text-center animate-scale-in">
            <p className="text-sm font-medium text-ink-200 mb-4">{t('play.promoteTo')}</p>
            <div className="flex gap-2.5">
              {(['q', 'r', 'b', 'n'] as const).map((piece) => (
                <button
                  key={piece}
                  type="button"
                  onClick={() => choosePromotion(piece)}
                  className="w-14 h-14 rounded-xl glass flex items-center justify-center text-3xl hover:bg-accent-400/20 hover:border-accent-400/60 transition-all duration-200 hover:-translate-y-0.5"
                >
                  <span className={chess.turn() === 'w' ? 'piece-white piece-glyph' : 'piece-black piece-glyph'}>
                    {pieceGlyph(piece, chess.turn())}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
