import * as THREE from 'three';

/**
 * Chess pieces are turned on a lathe in real life, so we model them the same way:
 * each piece is a 2D silhouette (its profile from the central axis outwards)
 * revolved 360°. The knight is the one exception — a real knight is carved, not
 * turned — so it gets a lathed base plus a sculpted head built from primitives.
 *
 * All profiles are authored in "board units" where 1 unit = one square, and every
 * piece stands on the board plane (y = 0) growing upwards.
 */

export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

const LATHE_SEGMENTS = 64;

/** Piece heights, proportioned like a Staunton set (king tallest, pawn shortest). */
export const PIECE_HEIGHT: Record<PieceType, number> = {
  p: 0.525,
  n: 0.64,
  b: 0.73,
  r: 0.578,
  q: 0.822,
  k: 0.805,
};

/**
 * A shared base profile keeps every piece sitting on the same footprint —
 * a wide foot, a concave sweep inwards, then the collar the piece body rises from.
 */
function baseProfile(radius: number): THREE.Vector2[] {
  return [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(radius, 0),
    new THREE.Vector2(radius, 0.03),
    new THREE.Vector2(radius * 0.92, 0.055),
    new THREE.Vector2(radius * 0.7, 0.075),
    // Pinches in hard above the foot: the narrow waist is what separates one
    // piece's silhouette from the next when the whole set is seen from above.
    new THREE.Vector2(radius * 0.48, 0.115),
    new THREE.Vector2(radius * 0.4, 0.16),
  ];
}

/** Smooths a polyline profile into a curved one so the lathe reads as turned wood. */
function smooth(points: THREE.Vector2[], divisions = 4): THREE.Vector2[] {
  const curve = new THREE.SplineCurve(points);
  return curve.getPoints(points.length * divisions);
}

function pawnProfile(): THREE.Vector2[] {
  return smooth([
    ...baseProfile(0.235),
    new THREE.Vector2(0.098, 0.2),
    new THREE.Vector2(0.082, 0.25),
    // Collar flaring out under the head, then a clean neck into the ball.
    new THREE.Vector2(0.135, 0.285),
    new THREE.Vector2(0.128, 0.305),
    new THREE.Vector2(0.075, 0.33),
    new THREE.Vector2(0.072, 0.35),
    new THREE.Vector2(0.115, 0.395),
    new THREE.Vector2(0.12, 0.44),
    new THREE.Vector2(0.095, 0.487),
    new THREE.Vector2(0.045, 0.515),
    new THREE.Vector2(0, 0.525),
  ]);
}

function rookProfile(): THREE.Vector2[] {
  return smooth([
    ...baseProfile(0.25),
    // A rook is a tower: near-parallel sides, then a sharp flare into the crown.
    new THREE.Vector2(0.145, 0.22),
    new THREE.Vector2(0.138, 0.33),
    new THREE.Vector2(0.142, 0.41),
    new THREE.Vector2(0.185, 0.45),
    new THREE.Vector2(0.205, 0.48),
    new THREE.Vector2(0.205, 0.55),
    new THREE.Vector2(0.16, 0.55),
    // Hollowed rim so the battlements sit on a wall, not a solid disc.
    new THREE.Vector2(0.155, 0.5),
    new THREE.Vector2(0, 0.5),
  ]);
}

function bishopProfile(): THREE.Vector2[] {
  return smooth([
    ...baseProfile(0.235),
    new THREE.Vector2(0.105, 0.22),
    new THREE.Vector2(0.088, 0.31),
    // Collar, then the mitre: a teardrop that swells and tapers to the finial.
    new THREE.Vector2(0.142, 0.35),
    new THREE.Vector2(0.138, 0.375),
    new THREE.Vector2(0.085, 0.4),
    new THREE.Vector2(0.115, 0.46),
    new THREE.Vector2(0.132, 0.54),
    new THREE.Vector2(0.115, 0.61),
    new THREE.Vector2(0.062, 0.665),
    new THREE.Vector2(0.028, 0.688),
    new THREE.Vector2(0.048, 0.706),
    new THREE.Vector2(0.022, 0.725),
    new THREE.Vector2(0, 0.73),
  ]);
}

function queenProfile(): THREE.Vector2[] {
  return smooth([
    ...baseProfile(0.265),
    // Tall and slender through the stem so the crown reads as the widest point.
    new THREE.Vector2(0.125, 0.24),
    new THREE.Vector2(0.1, 0.38),
    new THREE.Vector2(0.155, 0.43),
    new THREE.Vector2(0.15, 0.46),
    new THREE.Vector2(0.1, 0.5),
    new THREE.Vector2(0.13, 0.59),
    new THREE.Vector2(0.175, 0.665),
    new THREE.Vector2(0.195, 0.705),
    // Undercut beneath the coronet, then the small dome the finial sits on.
    new THREE.Vector2(0.17, 0.735),
    new THREE.Vector2(0.088, 0.762),
    new THREE.Vector2(0.075, 0.788),
    new THREE.Vector2(0.045, 0.812),
    new THREE.Vector2(0, 0.822),
  ]);
}

function kingProfile(): THREE.Vector2[] {
  return smooth([
    ...baseProfile(0.265),
    new THREE.Vector2(0.13, 0.25),
    new THREE.Vector2(0.105, 0.4),
    new THREE.Vector2(0.16, 0.45),
    new THREE.Vector2(0.155, 0.48),
    new THREE.Vector2(0.105, 0.52),
    new THREE.Vector2(0.135, 0.61),
    new THREE.Vector2(0.18, 0.69),
    // A flat crown band, unlike the queen's pointed coronet — the pair is meant
    // to be told apart at a glance from across the board.
    new THREE.Vector2(0.2, 0.73),
    new THREE.Vector2(0.195, 0.765),
    new THREE.Vector2(0.15, 0.79),
    new THREE.Vector2(0.09, 0.8),
    new THREE.Vector2(0, 0.805),
  ]);
}

const PROFILES: Record<Exclude<PieceType, 'n'>, () => THREE.Vector2[]> = {
  p: pawnProfile,
  r: rookProfile,
  b: bishopProfile,
  q: queenProfile,
  k: kingProfile,
};

/**
 * Geometries are pure functions of piece type, so they are built once and shared
 * across all 32 pieces — without this the scene would allocate a fresh lathe per
 * piece on every board update.
 */
const geometryCache = new Map<string, THREE.BufferGeometry>();

function cached(key: string, build: () => THREE.BufferGeometry): THREE.BufferGeometry {
  const hit = geometryCache.get(key);
  if (hit) return hit;
  const geometry = build();
  geometryCache.set(key, geometry);
  return geometry;
}

/** The revolved body of a piece (everything except knight heads and rook crenellations). */
export function getBodyGeometry(type: PieceType): THREE.BufferGeometry {
  return cached(`body-${type}`, () => {
    const profile = type === 'n' ? knightBaseProfile() : PROFILES[type]();
    const geometry = new THREE.LatheGeometry(profile, LATHE_SEGMENTS);
    geometry.computeVertexNormals();
    return geometry;
  });
}

function knightBaseProfile(): THREE.Vector2[] {
  return smooth([
    ...baseProfile(0.235),
    new THREE.Vector2(0.115, 0.21),
    new THREE.Vector2(0.108, 0.27),
    // Small collar for the carved head to sit on.
    new THREE.Vector2(0.145, 0.305),
    new THREE.Vector2(0.115, 0.335),
    new THREE.Vector2(0, 0.345),
  ]);
}

/** The four battlements around a rook's crown. */
export function getRookCrenellationGeometry(): THREE.BufferGeometry {
  return cached('rook-crenel', () => new THREE.BoxGeometry(0.1, 0.09, 0.1));
}

export const ROOK_CRENEL_POSITIONS: [number, number, number][] = [
  [0.13, 0.578, 0],
  [-0.13, 0.578, 0],
  [0, 0.578, 0.13],
  [0, 0.578, -0.13],
];

/** The sphere finial on top of a queen's crown. */
export function getQueenFinialGeometry(): THREE.BufferGeometry {
  return cached('queen-finial', () => new THREE.SphereGeometry(0.05, 24, 16));
}

/** The points of a queen's coronet, arranged in a ring. */
export function getQueenPointGeometry(): THREE.BufferGeometry {
  return cached('queen-point', () => new THREE.ConeGeometry(0.032, 0.075, 12));
}

export const QUEEN_POINT_COUNT = 8;
export const QUEEN_POINT_RADIUS = 0.168;
export const QUEEN_POINT_Y = 0.745;

/** The cross crowning the king. */
export function getKingCrossGeometry(): THREE.BufferGeometry {
  return cached('king-cross', () => {
    const vertical = new THREE.BoxGeometry(0.05, 0.16, 0.05);
    const horizontal = new THREE.BoxGeometry(0.13, 0.05, 0.05);
    horizontal.translate(0, 0.025, 0);
    return mergeGeometries([vertical, horizontal]);
  });
}

/** The slot cut across a bishop's mitre, faked as a thin dark box. */
export function getBishopSlitGeometry(): THREE.BufferGeometry {
  return cached('bishop-slit', () => new THREE.BoxGeometry(0.016, 0.1, 0.14));
}

/**
 * The knight's head: a carved shape approximated by a stretched, tilted muzzle
 * block, a neck, a snout and two ears. Returned pre-merged so a knight is still
 * just two draw calls (base + head).
 */
export function getKnightHeadGeometry(): THREE.BufferGeometry {
  return cached('knight-head', () => {
    const parts: THREE.BufferGeometry[] = [];

    const neck = new THREE.CylinderGeometry(0.12, 0.15, 0.16, 24);
    neck.translate(0, 0.06, 0);
    neck.rotateX(-0.18);
    parts.push(neck);

    const skull = new THREE.SphereGeometry(0.125, 24, 20);
    skull.scale(1, 1.05, 1.15);
    skull.translate(0, 0.19, 0.015);
    parts.push(skull);

    const muzzle = new THREE.BoxGeometry(0.13, 0.115, 0.2);
    muzzle.rotateX(0.34);
    muzzle.translate(0, 0.17, 0.15);
    parts.push(muzzle);

    const snout = new THREE.SphereGeometry(0.062, 18, 14);
    snout.scale(1, 0.85, 1);
    snout.translate(0, 0.135, 0.235);
    parts.push(snout);

    const jaw = new THREE.BoxGeometry(0.11, 0.07, 0.13);
    jaw.rotateX(0.22);
    jaw.translate(0, 0.105, 0.13);
    parts.push(jaw);

    const mane = new THREE.BoxGeometry(0.07, 0.24, 0.11);
    mane.rotateX(-0.42);
    mane.translate(0, 0.19, -0.11);
    parts.push(mane);

    for (const side of [-1, 1]) {
      const ear = new THREE.ConeGeometry(0.038, 0.1, 12);
      ear.rotateX(-0.16);
      ear.translate(side * 0.06, 0.3, -0.02);
      parts.push(ear);
    }

    const merged = mergeGeometries(parts);
    merged.computeVertexNormals();
    return merged;
  });
}

/** The knight head sits on top of its lathed base. */
export const KNIGHT_HEAD_Y = 0.32;

/**
 * Minimal geometry merge — drei's BufferGeometryUtils would pull the whole utils
 * bundle in for what is, here, a concat of position/normal/uv arrays from
 * geometries we control and know are all non-indexed-compatible.
 */
function mergeGeometries(geometries: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const nonIndexed = geometries.map((g) => (g.index ? g.toNonIndexed() : g));

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];

  for (const geometry of nonIndexed) {
    const position = geometry.getAttribute('position');
    const normal = geometry.getAttribute('normal');
    const uv = geometry.getAttribute('uv');

    for (let i = 0; i < position.count; i++) {
      positions.push(position.getX(i), position.getY(i), position.getZ(i));
      if (normal) normals.push(normal.getX(i), normal.getY(i), normal.getZ(i));
      if (uv) uvs.push(uv.getX(i), uv.getY(i));
    }
  }

  const result = new THREE.BufferGeometry();
  result.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  if (normals.length) result.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  if (uvs.length) result.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return result;
}

/** Frees every cached geometry. Only for tests and hot-reload teardown. */
export function disposePieceGeometries(): void {
  for (const geometry of geometryCache.values()) geometry.dispose();
  geometryCache.clear();
}
