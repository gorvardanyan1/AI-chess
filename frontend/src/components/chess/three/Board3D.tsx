import { useMemo } from 'react';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import type { Square } from 'chess.js';
import {
  BOARD_SIZE,
  BOARD_THICKNESS,
  BORDER_WIDTH,
  allSquares,
  isDarkSquare,
  squareToWorld,
} from './boardCoords';

interface Board3DProps {
  orientation: 'white' | 'black';
  legalTargets: Set<string>;
  selected: Square | null;
  lastMove?: { from: string; to: string };
  interactive: boolean;
  onSquareClick: (square: Square) => void;
}

const LIGHT_SQUARE = '#eaddc4';
const DARK_SQUARE = '#9c6b3f';
const BORDER_COLOR = '#3f3830';
const LABEL_COLOR = '#b3aa97';

const SQUARE_GEOMETRY = new THREE.BoxGeometry(1, 0.06, 1);

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['1', '2', '3', '4', '5', '6', '7', '8'];

export function Board3D({
  orientation,
  legalTargets,
  selected,
  lastMove,
  interactive,
  onSquareClick,
}: Board3DProps) {
  const squares = useMemo(() => allSquares(), []);

  // envMapIntensity is held low so the squares keep their painted wood colour
  // instead of picking up the surrounding environment and turning grey.
  const lightMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: LIGHT_SQUARE,
        roughness: 0.72,
        metalness: 0,
        envMapIntensity: 0.25,
      }),
    []
  );
  const darkMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: DARK_SQUARE,
        roughness: 0.68,
        metalness: 0,
        envMapIntensity: 0.25,
      }),
    []
  );

  return (
    <group>
      {/* Frame and body of the board */}
      <mesh position={[0, -BOARD_THICKNESS / 2 - 0.02, 0]} receiveShadow castShadow>
        <boxGeometry
          args={[BOARD_SIZE + BORDER_WIDTH * 2, BOARD_THICKNESS, BOARD_SIZE + BORDER_WIDTH * 2]}
        />
        <meshStandardMaterial color={BORDER_COLOR} roughness={0.5} metalness={0.08} />
      </mesh>

      {/* Playing surface */}
      {squares.map((square) => {
        const [x, z] = squareToWorld(square);
        const dark = isDarkSquare(square);
        const isLastMove = lastMove && (lastMove.from === square || lastMove.to === square);
        const isTarget = legalTargets.has(square);
        const isSelected = selected === square;

        return (
          <group key={square}>
            <mesh
              geometry={SQUARE_GEOMETRY}
              material={dark ? darkMaterial : lightMaterial}
              position={[x, -0.03, z]}
              receiveShadow
              onClick={(e) => {
                if (!interactive) return;
                e.stopPropagation();
                onSquareClick(square);
              }}
            />

            {/* Highlights float just above the surface to avoid z-fighting. */}
            {isLastMove && (
              <mesh position={[x, 0.002, z]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[1, 1]} />
                <meshBasicMaterial color="#f5a623" transparent opacity={0.28} depthWrite={false} />
              </mesh>
            )}

            {isSelected && (
              <mesh position={[x, 0.003, z]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[1, 1]} />
                <meshBasicMaterial color="#f5a623" transparent opacity={0.45} depthWrite={false} />
              </mesh>
            )}

            {isTarget && (
              <mesh
                position={[x, 0.004, z]}
                rotation={[-Math.PI / 2, 0, 0]}
                onClick={(e) => {
                  if (!interactive) return;
                  e.stopPropagation();
                  onSquareClick(square);
                }}
              >
                <circleGeometry args={[0.17, 24]} />
                <meshBasicMaterial color="#f5a623" transparent opacity={0.7} depthWrite={false} />
              </mesh>
            )}
          </group>
        );
      })}

      <Coordinates orientation={orientation} />
    </group>
  );
}

/**
 * File and rank labels engraved on the border. They are rotated to stay upright
 * from whichever side the player is sitting on.
 */
function Coordinates({ orientation }: { orientation: 'white' | 'black' }) {
  const flip = orientation === 'black';
  const edge = BOARD_SIZE / 2 + BORDER_WIDTH / 2;
  const y = 0.005;

  return (
    <group>
      {FILES.map((file, i) => (
        <Text
          key={file}
          position={[i - 3.5, y, flip ? -edge : edge]}
          rotation={[-Math.PI / 2, 0, flip ? Math.PI : 0]}
          fontSize={0.26}
          color={LABEL_COLOR}
          anchorX="center"
          anchorY="middle"
        >
          {file}
        </Text>
      ))}
      {RANKS.map((rank, i) => (
        <Text
          key={rank}
          position={[flip ? edge : -edge, y, 3.5 - i]}
          rotation={[-Math.PI / 2, 0, flip ? Math.PI : 0]}
          fontSize={0.26}
          color={LABEL_COLOR}
          anchorX="center"
          anchorY="middle"
        >
          {rank}
        </Text>
      ))}
    </group>
  );
}
