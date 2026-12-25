import { CanvasPalette } from "../themePalettes";

export type { CanvasPalette };

export type CanvasAIMode =
  | "core"
  | "hexagons"
  | "shards"
  | "neural"
  | "quantum"
  | "vortex"
  | "matrix"
  | "stars";

export interface CanvasEffects {
  glow: boolean;
  motionSmear: boolean;
  pulse: boolean;
  pixelate: boolean;
  cursorTrail: boolean;
}

export type ActiveArcadeGame = "none" | "defender" | "stars" | "neural";
export type InternalTier = "eco" | "standard";
export type PolyKind = 0 | 1 | 2 | 3;
export type RainVisualPattern = "wireframe" | "filled" | "dashed" | "nested" | "rare";

export type RoguelikeUpgradeId =
  | "spread"
  | "mega"
  | "chain"
  | "swarm"
  | "chrono"
  | "drone"
  | "shield"
  | "crit";

export interface RoguelikeUpgrade {
  id: RoguelikeUpgradeId;
  icon: string;
  titleHe: string;
  titleEn: string;
  descHe: string;
  descEn: string;
}

export const ROGUELIKE_UPGRADES: RoguelikeUpgrade[] = [
  {
    id: "spread",
    icon: "🔱",
    titleHe: "ירי מתפצל",
    titleEn: "Spread Shot",
    descHe: "+2 קרני לייזר נוספות בכל ירייה",
    descEn: "+2 spread lasers per shot",
  },
  {
    id: "mega",
    icon: "💥",
    titleHe: "תותח פלזמה",
    titleEn: "Mega Plasma",
    descHe: "קרן ענקית עם רדיוס פגיעה +55%",
    descEn: "Giant beam with +55% blast radius",
  },
  {
    id: "chain",
    icon: "⚡",
    titleHe: "ברק שרשרת",
    titleEn: "Chain Lightning",
    descHe: "כל פגיעה קופצת בברק ל-2 מטרות סמוכות",
    descEn: "Hits arc lightning to 2 nearby targets",
  },
  {
    id: "swarm",
    icon: "🌀",
    titleHe: "נחיל ×2 ניקוד",
    titleEn: "Swarm 2× Score",
    descHe: "יותר אויבים · כל הריגה שווה כפול נקודות!",
    descEn: "+60% enemies · ALL kills grant 2× score!",
  },
  {
    id: "chrono",
    icon: "❄️",
    titleHe: "שדה האטת זמן",
    titleEn: "Chrono Field",
    descHe: "מאט את כל האויבים ב-35%",
    descEn: "Slows all falling enemies by 35%",
  },
  {
    id: "drone",
    icon: "🚀",
    titleHe: "רחפן AI תוקף",
    titleEn: "Auto AI Drone",
    descHe: "רחפן מסתובב שיורה אוטומטית כל 0.85 ש׳",
    descEn: "Orbiting drone auto-zaps targets every 0.85s",
  },
  {
    id: "shield",
    icon: "🛡️",
    titleHe: "מגן + גל EMP",
    titleEn: "Shield + EMP",
    descHe: "+1 חיים ופיצוץ EMP שמנקה את המסך!",
    descEn: "+1 Shield & instant screen-clearing EMP!",
  },
  {
    id: "crit",
    icon: "🎯",
    titleHe: "קריטיקל ×3",
    titleEn: "Crit Overdrive",
    descHe: "40% סיכוי לפיצוץ זהב ×3 ניקוד ונזק",
    descEn: "40% chance for 3× golden crit damage & score",
  },
];

export interface ArcadeUpdateDetail {
  game: ActiveArcadeGame;
  score: number;
  best: number;
  wave: number;
  shields: number;
  maxShields: number;
  combo: number;
  bestCombo: number;
  bossHpPct: number | null;
  draftChoices: RoguelikeUpgrade[] | null;
  activeUpgrades: RoguelikeUpgradeId[];
  neuralPhase?: "watch" | "recall" | "success" | "fail";
  neuralLevel?: number;
  finished: boolean;
}

export interface Point {
  baseX: number;
  baseY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  speed: number;
  radius?: number;
  angle?: number;
  nodeSize?: number;
}

export interface PolygonShape {
  indices: number[];
  colorSeed: number;
  shrink?: number;
}

export interface SignalPulse {
  fromIdx: number;
  toIdx: number;
  t: number;
  speed: number;
}

export interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  vAngle: number;
  life: number;
  maxLife: number;
  hue: number;
}

export interface ShockRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  hueShift: number;
}

export interface WaterRipple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  strength: number;
}

export interface ShootingComet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  hue: number;
}

export interface TrailSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  hue: number;
}

export interface MatrixColumn {
  x: number;
  y: number;
  speed: number;
  length: number;
  seed: number;
}

export interface RainShape {
  x: number;
  y: number;
  z: number;
  vy: number;
  vx: number;
  baseScale: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  vrz: number;
  kind: PolyKind;
  pattern: RainVisualPattern;
  tintAlt: boolean;
  rareHue: number;
}

export interface LiveColorState {
  hueBase: number;
  hueSpread: number;
  satBase: number;
  satLightBoost: number;
  strokeRgb: [number, number, number];
  altRgb: [number, number, number];
  glowRgb: [number, number, number];
}

export const MATRIX_GLYPHS = "01アイウエオカキクケコ∑λΩ{}<>/=+-";

export const POLY_VERTS: Array<Array<[number, number, number]>> = [
  [
    [0, 1.05, 0],
    [-0.95, -0.35, 0.55],
    [0.95, -0.35, 0.55],
    [0, -0.35, -1.1],
  ],
  [
    [0, 1.15, 0],
    [0, -1.15, 0],
    [0.95, 0, 0],
    [-0.95, 0, 0],
    [0, 0, 0.95],
    [0, 0, -0.95],
  ],
  [
    [-0.7, -0.7, -0.7],
    [0.7, -0.7, -0.7],
    [0.7, 0.7, -0.7],
    [-0.7, 0.7, -0.7],
    [-0.7, -0.7, 0.7],
    [0.7, -0.7, 0.7],
    [0.7, 0.7, 0.7],
    [-0.7, 0.7, 0.7],
  ],
  [
    [0, 1.45, 0],
    [0, -1.45, 0],
    [0.75, 0, 0],
    [0.375, 0, 0.65],
    [-0.375, 0, 0.65],
    [-0.75, 0, 0],
    [-0.375, 0, -0.65],
    [0.375, 0, -0.65],
  ],
];

export const POLY_EDGES: Array<Array<[number, number]>> = [
  [
    [0, 1], [0, 2], [0, 3], [1, 2], [2, 3], [3, 1],
  ],
  [
    [0, 2], [0, 3], [0, 4], [0, 5],
    [1, 2], [1, 3], [1, 4], [1, 5],
    [2, 4], [4, 3], [3, 5], [5, 2],
  ],
  [
    [0, 1], [1, 2], [2, 3], [3, 0],
    [4, 5], [5, 6], [6, 7], [7, 4],
    [0, 4], [1, 5], [2, 6], [3, 7],
  ],
  [
    [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [0, 7],
    [1, 2], [1, 3], [1, 4], [1, 5], [1, 6], [1, 7],
    [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 2],
  ],
];

export const POLY_FACES: Array<Array<number[]>> = [
  [
    [0, 1, 2], [0, 2, 3], [0, 3, 1], [1, 3, 2],
  ],
  [
    [0, 4, 2], [0, 2, 5], [0, 5, 3], [0, 3, 4],
    [1, 2, 4], [1, 5, 2], [1, 3, 5], [1, 4, 3],
  ],
  [
    [0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4],
    [2, 3, 7, 6], [0, 3, 7, 4], [1, 2, 6, 5],
  ],
  [
    [0, 2, 3], [0, 3, 4], [0, 4, 5], [0, 5, 6], [0, 6, 7], [0, 7, 2],
    [1, 3, 2], [1, 4, 3], [1, 5, 4], [1, 6, 5], [1, 7, 6], [1, 2, 7],
  ],
];

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function lerpHue(a: number, b: number, t: number): number {
  let diff = ((b - a + 540) % 360) - 180;
  if (diff < -180) diff += 360;
  return (a + diff * t + 360) % 360;
}

export function pickRandomPattern(forceRare = false): RainVisualPattern {
  if (forceRare) return "rare";
  const r = Math.random();
  if (r < 0.09) return "rare";
  if (r < 0.27) return "nested";
  if (r < 0.45) return "dashed";
  if (r < 0.74) return "filled";
  return "wireframe";
}

export function createRainShape(width: number, y: number, forceRare = false): RainShape {
  const pattern = pickRandomPattern(forceRare);
  const isRare = pattern === "rare";
  const kind: PolyKind = isRare
    ? 3
    : pattern === "nested"
    ? 2
    : (Math.floor(Math.random() * 4) as PolyKind);

  const sizeRoll = Math.random();
  const baseScale = isRare
    ? 44 + Math.random() * 14
    : sizeRoll < 0.35
    ? 18 + Math.random() * 11
    : sizeRoll < 0.8
    ? 30 + Math.random() * 16
    : 46 + Math.random() * 16;

  return {
    x: Math.random() * width,
    y,
    z: 0.62 + Math.random() * 0.72,
    vy: isRare ? 16 + Math.random() * 10 : 17 + Math.random() * 24,
    vx: (Math.random() - 0.5) * 9,
    baseScale,
    rx: Math.random() * Math.PI * 2,
    ry: Math.random() * Math.PI * 2,
    rz: Math.random() * Math.PI * 2,
    vrx: (Math.random() - 0.5) * 0.9,
    vry: (Math.random() - 0.5) * 0.9,
    vrz: (Math.random() - 0.5) * 0.6,
    kind,
    pattern,
    tintAlt: Math.random() < 0.35,
    rareHue: Math.random() * 360,
  };
}
