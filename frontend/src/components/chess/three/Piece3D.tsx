import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Color } from 'chess.js';
import { acquireHoverCursor } from './hoverCursor';
import {
  KNIGHT_HEAD_Y,
  PIECE_HEIGHT,
  QUEEN_POINT_COUNT,
  QUEEN_POINT_RADIUS,
  QUEEN_POINT_Y,
  ROOK_CRENEL_POSITIONS,
  getBishopSlitGeometry,
  getBodyGeometry,
  getKingCrossGeometry,
  getKnightHeadGeometry,
  getQueenFinialGeometry,
  getQueenPointGeometry,
  getRookCrenellationGeometry,
  type PieceType,
} from './pieceGeometry';

interface Piece3DProps {
  type: PieceType;
  color: Color;
  position: [number, number];
  selected: boolean;
  inCheck: boolean;
  interactive: boolean;
  onSelect: () => void;
}

/** Both sets share one material each so the GPU can batch them. */
const WHITE_MATERIAL = new THREE.MeshStandardMaterial({
  // Deliberately below pure white so the lit faces have somewhere to go before
  // clipping — a brighter base blows the highlights out and flattens the turning.
  color: '#e0d2b4',
  roughness: 0.5,
  metalness: 0.04,
  envMapIntensity: 0.6,
});

const BLACK_MATERIAL = new THREE.MeshStandardMaterial({
  // Lifted off true black and given a stronger env response, otherwise the dark
  // set reads as a silhouette with no visible shape.
  color: '#3a2c1f',
  roughness: 0.44,
  metalness: 0.1,
  envMapIntensity: 0.9,
});

const SELECTED_EMISSIVE = new THREE.Color('#f5a623');
const CHECK_EMISSIVE = new THREE.Color('#c93748');

/**
 * The profiles are authored so a king is ~0.92 units tall, which reads as squat
 * next to a 1-unit square. Real sets run roughly 1.5× the square width at the
 * king, so the whole set is scaled up uniformly to match that proportion.
 */
const PIECE_SCALE = 1.5;

/** How fast a piece slides to a new square, and how high it arcs on the way. */
const GLIDE_SPEED = 7.5;
const ARC_HEIGHT = 0.45;

/** How far a selected piece rises off its square, and how quickly it gets there. */
const SELECTED_LIFT = 0.18;
const LIFT_SPEED = 12;

export function Piece3D({
  type,
  color,
  position,
  selected,
  inCheck,
  interactive,
  onSelect,
}: Piece3DProps) {
  const group = useRef<THREE.Group>(null);
  const target = useRef(new THREE.Vector3(position[0], 0, position[1]));
  const hasEntered = useRef(false);
  const liftY = useRef(0);
  const releaseCursor = useRef<(() => void) | null>(null);

  // A hovered piece can be captured and unmounted before pointer-out fires, so
  // the cursor claim has to be released here too or it would never be given up.
  useEffect(
    () => () => {
      releaseCursor.current?.();
      releaseCursor.current = null;
    },
    []
  );

  // Losing interactivity (opponent's turn, game over) also has to drop the
  // claim — no pointer-out arrives when the piece simply stops responding.
  useEffect(() => {
    if (!interactive) {
      releaseCursor.current?.();
      releaseCursor.current = null;
    }
  }, [interactive]);

  // Each piece clones the shared material so it can carry its own highlight
  // without the emissive change bleeding onto every other piece of that colour.
  const material = useMemo(() => {
    const base = color === 'w' ? WHITE_MATERIAL : BLACK_MATERIAL;
    return base.clone();
  }, [color]);

  useEffect(() => () => material.dispose(), [material]);

  useEffect(() => {
    target.current.set(position[0], 0, position[1]);
    // A piece rendered for the first time (new game, page load, promotion) should
    // appear on its square rather than sliding in from the board's centre.
    if (!hasEntered.current && group.current) {
      group.current.position.copy(target.current);
      hasEntered.current = true;
    }
  }, [position]);

  useEffect(() => {
    const highlight = selected ? SELECTED_EMISSIVE : inCheck ? CHECK_EMISSIVE : null;
    if (highlight) {
      material.emissive.copy(highlight);
      material.emissiveIntensity = selected ? 0.55 : 0.75;
    } else {
      material.emissive.setRGB(0, 0, 0);
      material.emissiveIntensity = 0;
    }
  }, [selected, inCheck, material]);

  useFrame((_, delta) => {
    const mesh = group.current;
    if (!mesh) return;

    // A tab left in the background can hand back a multi-second delta on resume;
    // clamping keeps the easing stable instead of teleporting the piece.
    const step = Math.min(delta, 0.1);

    // Travel is tracked on the horizontal plane only. Measuring the full 3D
    // distance would include the piece's own lift, so a selected piece would
    // never settle: the lift would keep the distance above the rest threshold.
    const dx = target.current.x - mesh.position.x;
    const dz = target.current.z - mesh.position.z;
    const distance = Math.hypot(dx, dz);

    if (distance > 0.001) {
      // Frame-rate independent easing: the same fraction of the remaining
      // distance is covered per second regardless of how fast the display runs.
      const t = 1 - Math.exp(-GLIDE_SPEED * step);
      mesh.position.x += dx * t;
      mesh.position.z += dz * t;
    } else {
      mesh.position.x = target.current.x;
      mesh.position.z = target.current.z;
    }

    // Height is composed each frame from two independent parts: the arc over the
    // board while travelling, and the steady lift while selected. Easing `y`
    // directly would fight the arc, and never reach the lift height at rest.
    const travelArc = Math.sin(Math.min(distance / 2, 1) * Math.PI) * ARC_HEIGHT;
    const targetLift = selected ? SELECTED_LIFT : 0;
    liftY.current += (targetLift - liftY.current) * (1 - Math.exp(-LIFT_SPEED * step));
    mesh.position.y = travelArc + liftY.current;
  });

  return (
    <group
      ref={group}
      onClick={(e) => {
        if (!interactive) return;
        e.stopPropagation();
        onSelect();
      }}
      onPointerOver={(e) => {
        if (!interactive) return;
        e.stopPropagation();
        if (!releaseCursor.current) releaseCursor.current = acquireHoverCursor();
      }}
      onPointerOut={() => {
        releaseCursor.current?.();
        releaseCursor.current = null;
      }}
    >
      {/* Knights face their opponent, so black's are rotated to look the other way. */}
      <group rotation={[0, color === 'w' ? 0 : Math.PI, 0]} scale={PIECE_SCALE}>
        <mesh geometry={getBodyGeometry(type)} material={material} castShadow receiveShadow />

        {type === 'n' && (
          <mesh
            geometry={getKnightHeadGeometry()}
            material={material}
            position={[0, KNIGHT_HEAD_Y, 0]}
            castShadow
            receiveShadow
          />
        )}

        {type === 'r' &&
          ROOK_CRENEL_POSITIONS.map((pos, i) => (
            <mesh key={i} geometry={getRookCrenellationGeometry()} material={material} position={pos} castShadow />
          ))}

        {type === 'b' && (
          <mesh
            geometry={getBishopSlitGeometry()}
            material={material}
            position={[0, 0.605, 0]}
            rotation={[0, 0, 0.3]}
            castShadow
          />
        )}

        {type === 'q' && (
          <>
            <mesh
              geometry={getQueenFinialGeometry()}
              material={material}
              position={[0, PIECE_HEIGHT.q, 0]}
              castShadow
            />
            {Array.from({ length: QUEEN_POINT_COUNT }, (_, i) => {
              const angle = (i / QUEEN_POINT_COUNT) * Math.PI * 2;
              return (
                <mesh
                  key={i}
                  geometry={getQueenPointGeometry()}
                  material={material}
                  position={[
                    Math.cos(angle) * QUEEN_POINT_RADIUS,
                    QUEEN_POINT_Y,
                    Math.sin(angle) * QUEEN_POINT_RADIUS,
                  ]}
                  rotation={[Math.cos(angle) * 0.25, 0, -Math.sin(angle) * 0.25]}
                  castShadow
                />
              );
            })}
          </>
        )}

        {type === 'k' && (
          <mesh
            geometry={getKingCrossGeometry()}
            material={material}
            position={[0, PIECE_HEIGHT.k + 0.07, 0]}
            castShadow
          />
        )}
      </group>
    </group>
  );
}
