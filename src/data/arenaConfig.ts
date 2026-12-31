export interface ArenaLightingTheme {
  id: string;
  name: string;
  tierLabel: string;
  primaryNeon: string;      // Subtle highlight accent (e.g. 2PT warm amber)
  secondaryNeon: string;    // Paint / muted slate accent
  skyTop: string;           // Twilight sky & FogExp2 color
  ambientGround: string;    // Hemisphere ground color
  rimNeon: string;          // Matte basketball orange rim
}

export interface CourtDimensions {
  /** Full court length along Z axis (meters / units) */
  length: number;
  /** Full court width along X axis (meters / units) */
  width: number;
  /** Apron / out-of-bounds concrete margin around court lines */
  apronMargin: number;
  /** Hoop rim height from floor (FIBA/NBA standard 3.05m) */
  rimHeight: number;
  /** Hoop rim radius */
  rimRadius: number;
  /** Distance from baseline to rim center */
  rimOffsetFromBaseline: number;
  /** Backboard width and height */
  backboardWidth: number;
  backboardHeight: number;
  /** Paint Area (1-Point Key) width & length */
  paintWidth: number;
  paintLength: number;
  /** Three-Point Arc radius from rim center (Streetball 2-Point boundary) */
  threePointRadius: number;
  /** Corner straight-line distance from center X */
  threePointCornerX: number;
  /** Center court circle radius */
  centerCircleRadius: number;
}

export const COURT_DIMENSIONS: CourtDimensions = {
  length: 28,
  width: 15,
  apronMargin: 3.4,
  rimHeight: 3.05,
  rimRadius: 0.24,
  rimOffsetFromBaseline: 1.575,
  backboardWidth: 1.85,
  backboardHeight: 1.08,
  paintWidth: 4.9,
  paintLength: 5.8,
  threePointRadius: 6.75,
  threePointCornerX: 6.6,
  centerCircleRadius: 1.8,
};

/** Clean Street Edition v2.1 — Clean Urban Twilight Palette */
export const CLEAN_TWILIGHT_PALETTE = {
  courtMatte: '#2E343E',
  paintSlateBlue: '#3B526B',
  courtLinesIvory: '#E5E7EB',
  twoPointSubtleHighlight: '#FBBF24',
  skyTwilight: '#1E2532',
  hemiSky: '#CBD5E1',
  hemiGround: '#1E293B',
  sunTwilight: '#FFF3E0',
  floodlightWarm: '#FFE4B5',
  rimMatteOrange: '#EA580C',
  backboardFrameGrey: '#94A3B8',
  netNaturalWhite: '#F3F4F6',
} as const;

export const ARENA_THEMES: ArenaLightingTheme[] = [
  {
    id: 'clean-urban-twilight',
    name: 'Clean Urban Twilight',
    tierLabel: 'CLEAN STREET EDITION v2.1',
    primaryNeon: '#FBBF24',
    secondaryNeon: '#3B526B',
    skyTop: '#1E2532',
    ambientGround: '#1E293B',
    rimNeon: '#EA580C',
  },
];

export type ShotScoreZone = 'PAINT_1PT' | 'ARC_2PT';

/**
 * Evaluates streetball scoring zone based on horizontal 2D distance (x, z)
 * from the active target hoop center:
 * - Inside Three-Point Arc (including Paint Area & Dunks) = 1 Point
 * - On or Beyond Three-Point Arc = 2 Points
 */
export function evaluateShotZone(
  playerX: number,
  playerZ: number,
  targetHoopZ: number,
  dims: CourtDimensions = COURT_DIMENSIONS
): { zone: ShotScoreZone; points: 1 | 2; distanceToRim: number } {
  const dx = playerX;
  const dz = playerZ - targetHoopZ;
  const distanceToRim = Math.hypot(dx, dz);

  const isCornerBeyondArc = Math.abs(playerX) >= dims.threePointCornerX;
  const isBeyondArc = distanceToRim >= dims.threePointRadius || isCornerBeyondArc;

  if (isBeyondArc) {
    return { zone: 'ARC_2PT', points: 2, distanceToRim };
  }
  return { zone: 'PAINT_1PT', points: 1, distanceToRim };
}
