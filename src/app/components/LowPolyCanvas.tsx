"use client";

import { useEffect, useRef, useCallback } from "react";
import { publishCanvasTelemetry } from "../lib/canvasTelemetry";
import {
  CanvasPalette,
  PALETTE_THEMES,
  applySiteAccent,
  hslToRgb,
} from "../lib/themePalettes";

export type { CanvasPalette };

export type CanvasAIMode =
  | "core"      // True directional-lit Low-Poly Facets
  | "hexagons"  // Glowing Honeycomb cells with inner rings
  | "shards"    // Shattered floating crystal prism islands
  | "neural"    // Pure AI Neural Network with live firing pulses
  | "quantum"   // Flowing 3D-projected glowing Energy Wave ribbons
  | "vortex"    // Rotating Polar Spiral Galaxy
  | "matrix"    // Falling neon cyber code rain
  | "stars";    // Deep twinkling starfield with cursor constellations

export interface CanvasEffects {
  glow: boolean;
  motionSmear: boolean;
  pulse: boolean;
  pixelate: boolean;
  cursorTrail: boolean;
}

export type ActiveArcadeGame = "none" | "defender" | "stars";

export interface ArcadeUpdateDetail {
  game: ActiveArcadeGame;
  score: number;
  best: number;
  timeLeft: number;
  combo: number;
  wave: number;
  progress: number;
  total: number;
  customLinks: number;
  finished: boolean;
}

interface CustomStarLink {
  a: number;
  b: number;
  pulse: number;
}

interface DefenderTarget {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  rot: number;
  vrot: number;
  sides: number;
  gold: boolean;
}

interface LaserBeam {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
  maxLife: number;
  hit: boolean;
}

interface FloatScore {
  x: number;
  y: number;
  text: string;
  life: number;
  maxLife: number;
  gold: boolean;
}

interface StarNode {
  nx: number; // normalized 0..1 inside letter box
  ny: number;
  letter: "N" | "B";
}

// 11 crisp anchor stars forming giant "N" (4 stars) and "B" (7 stars)
const NB_STAR_NODES: StarNode[] = [
  // N: bottom-left -> top-left -> bottom-right -> top-right
  { nx: 0.14, ny: 0.8, letter: "N" },
  { nx: 0.14, ny: 0.2, letter: "N" },
  { nx: 0.42, ny: 0.8, letter: "N" },
  { nx: 0.42, ny: 0.2, letter: "N" },
  // B: top-left -> bottom-left -> bottom-mid -> mid-right-low -> center -> top-right -> top-left
  { nx: 0.58, ny: 0.2, letter: "B" },
  { nx: 0.58, ny: 0.8, letter: "B" },
  { nx: 0.82, ny: 0.78, letter: "B" },
  { nx: 0.86, ny: 0.62, letter: "B" },
  { nx: 0.68, ny: 0.5, letter: "B" },
  { nx: 0.84, ny: 0.35, letter: "B" },
  { nx: 0.76, ny: 0.2, letter: "B" },
];

type InternalTier = "eco" | "standard";
type PolyKind = 0 | 1 | 2 | 3; // 0: tetra, 1: octa, 2: cube, 3: hex-crystal
type RainVisualPattern = "wireframe" | "filled" | "dashed" | "nested" | "rare";

interface Point {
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

interface PolygonShape {
  indices: number[];
  colorSeed: number;
  shrink?: number;
}

interface SignalPulse {
  fromIdx: number;
  toIdx: number;
  t: number;
  speed: number;
}

interface BurstParticle {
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

interface ShockRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  hueShift: number;
}

interface ShootingComet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  hue: number;
}

interface TrailSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  hue: number;
}

interface MatrixColumn {
  x: number;
  y: number;
  speed: number;
  length: number;
  seed: number;
}

const MATRIX_GLYPHS = "01アイウエオカキクケコ∑λΩ{}<>/=+-";

interface RainShape {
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

interface LiveColorState {
  hueBase: number;
  hueSpread: number;
  satBase: number;
  satLightBoost: number;
  strokeRgb: [number, number, number];
  altRgb: [number, number, number];
  glowRgb: [number, number, number];
}

// 4 rich 3D polyhedra (Pyramid, Diamond, Cube, Elongated Hex Crystal)
const POLY_VERTS: Array<Array<[number, number, number]>> = [
  // 0: Tetrahedron
  [
    [0, 1.05, 0],
    [-0.95, -0.35, 0.55],
    [0.95, -0.35, 0.55],
    [0, -0.35, -1.1],
  ],
  // 1: Octahedron (Diamond)
  [
    [0, 1.15, 0],
    [0, -1.15, 0],
    [0.95, 0, 0],
    [-0.95, 0, 0],
    [0, 0, 0.95],
    [0, 0, -0.95],
  ],
  // 2: Cube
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
  // 3: Elongated Hexagonal Bipyramid (Rare Crystal Gem!)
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

const POLY_EDGES: Array<Array<[number, number]>> = [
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

const POLY_FACES: Array<Array<number[]>> = [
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

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpHue(a: number, b: number, t: number): number {
  let diff = ((b - a + 540) % 360) - 180;
  if (diff < -180) diff += 360;
  return (a + diff * t + 360) % 360;
}

function pickRandomPattern(forceRare = false): RainVisualPattern {
  if (forceRare) return "rare";
  const r = Math.random();
  if (r < 0.09) return "rare";      // ~9% special prismatic Easter Egg crystal!
  if (r < 0.27) return "nested";    // ~18% double nested 3D shape (core inside shell)
  if (r < 0.45) return "dashed";    // ~18% sci-fi dashed wireframe pattern
  if (r < 0.74) return "filled";    // ~29% translucent low-poly shaded 3D faces
  return "wireframe";               // ~26% crisp glowing wireframe
}

interface Props {
  mode?: CanvasAIMode;
  palette?: CanvasPalette;
  dynamicColors?: boolean;
  effects?: CanvasEffects;
  wireframeOnly?: boolean;
  paused?: boolean;
  resetSignal?: number;
  interactive?: boolean;
  activeGame?: ActiveArcadeGame;
  gameRestartSignal?: number;
}

export default function LowPolyCanvas({
  mode = "core",
  palette = "emerald",
  dynamicColors = false,
  effects = {
    glow: false,
    motionSmear: false,
    pulse: false,
    pixelate: false,
    cursorTrail: false,
  },
  wireframeOnly = false,
  paused = false,
  resetSignal = 0,
  interactive = true,
  activeGame = "none",
  gameRestartSignal = 0,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const modeRef = useRef<CanvasAIMode>(mode);
  const paletteRef = useRef<CanvasPalette>(palette);
  const dynamicColorsRef = useRef<boolean>(dynamicColors);
  const effectsRef = useRef<CanvasEffects>(effects);
  const wireframeRef = useRef<boolean>(wireframeOnly);
  const pausedRef = useRef<boolean>(paused);
  const activeGameRef = useRef<ActiveArcadeGame>(activeGame);
  const tierRef = useRef<InternalTier>("standard");

  const initSpec = PALETTE_THEMES[palette] ?? PALETTE_THEMES.emerald;
  const liveColorRef = useRef<LiveColorState>({
    hueBase: initSpec.hueBase,
    hueSpread: initSpec.hueSpread,
    satBase: initSpec.satBase,
    satLightBoost: initSpec.satLightBoost,
    strokeRgb: [...initSpec.strokeRgb],
    altRgb: [...initSpec.altRgb],
    glowRgb: [...initSpec.glowRgb],
  });

  const mouseRef = useRef({
    x: -1000,
    y: -1000,
    active: false,
    down: false,
  });

  const gyroRef = useRef({
    active: false,
    nx: 0.5,
    ny: 0.35,
  });

  const pointsRef = useRef<Point[]>([]);
  const polygonsRef = useRef<PolygonShape[]>([]);
  const rainRef = useRef<RainShape[]>([]);
  const pulsesRef = useRef<SignalPulse[]>([]);
  const burstsRef = useRef<BurstParticle[]>([]);
  const ringsRef = useRef<ShockRing[]>([]);
  const cometsRef = useRef<ShootingComet[]>([]);
  const trailRef = useRef<TrailSpark[]>([]);
  const matrixRef = useRef<MatrixColumn[]>([]);
  const defenderTargetsRef = useRef<DefenderTarget[]>([]);
  const lasersRef = useRef<LaserBeam[]>([]);
  const floatScoresRef = useRef<FloatScore[]>([]);
  const customStarLinksRef = useRef<CustomStarLink[]>([]);
  const selectedBgStarRef = useRef<number | null>(null);
  const arcadeStateRef = useRef({
    score: 0,
    best: 0,
    timeLeft: 30,
    combo: 0,
    wave: 1,
    starStep: 0,
    finished: false,
    spawnAccum: 0,
  });
  const rafRef = useRef<number | null>(null);

  useEffect(() => { modeRef.current = mode; }, [mode]);
  useEffect(() => { paletteRef.current = palette; }, [palette]);
  useEffect(() => { dynamicColorsRef.current = dynamicColors; }, [dynamicColors]);
  useEffect(() => { effectsRef.current = effects; }, [effects]);
  useEffect(() => { wireframeRef.current = wireframeOnly; }, [wireframeOnly]);
  useEffect(() => { pausedRef.current = paused; }, [paused]);
  const createRainShape = useCallback(
    (width: number, y: number, forceRare = false): RainShape => {
      const pattern = pickRandomPattern(forceRare);
      const isRare = pattern === "rare";
      const kind: PolyKind = isRare
        ? 3
        : pattern === "nested"
        ? 2
        : ((Math.floor(Math.random() * 4)) as PolyKind);

      // Rich organic mix of small, medium, and occasional bold foreground shapes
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
    },
    []
  );

  useEffect(() => {
    activeGameRef.current = activeGame;
    const st = arcadeStateRef.current;
    defenderTargetsRef.current = [];
    lasersRef.current = [];
    floatScoresRef.current = [];
    customStarLinksRef.current = [];
    selectedBgStarRef.current = null;
    let best = 0;
    try {
      best = parseInt(window.localStorage.getItem("nati_arcade_defender_best") || "0", 10) || 0;
    } catch {
      best = 0;
    }
    st.score = 0;
    st.best = best;
    st.timeLeft = 30;
    st.combo = 0;
    st.wave = 1;
    st.starStep = 0;
    st.finished = false;
    st.spawnAccum = 0;

    if (activeGame !== "none") {
      window.dispatchEvent(
        new CustomEvent<ArcadeUpdateDetail>("canvas-arcade-update", {
          detail: {
            game: activeGame,
            score: 0,
            best,
            timeLeft: 30,
            combo: 0,
            wave: 1,
            progress: 0,
            total: NB_STAR_NODES.length,
            customLinks: 0,
            finished: false,
          },
        })
      );
    }
  }, [activeGame, gameRestartSignal]);

  const initRain = useCallback(
    (width: number, height: number, tier: InternalTier) => {
      const count = tier === "eco" ? 9 : 16;
      const shapes: RainShape[] = [];
      for (let i = 0; i < count; i++) {
        // Guarantee at least 1 special rare prismatic crystal in the mix!
        shapes.push(createRainShape(width, Math.random() * height, i === 0));
      }
      rainRef.current = shapes;
    },
    [createRainShape]
  );

  const initGeometry = useCallback((width: number, height: number, tier: InternalTier) => {
    const curMode = modeRef.current;
    const points: Point[] = [];
    const polygons: PolygonShape[] = [];
    pulsesRef.current = [];

    const cfg =
      tier === "eco"
        ? { stepMult: 1.55, ringCount: 6, hexMult: 1.42, maxCols: 10, maxRows: 7, neuralCount: 38, starCount: 75 }
        : { stepMult: 1.15, ringCount: 8, hexMult: 1.1, maxCols: 14, maxRows: 10, neuralCount: 60, starCount: 120 };

    if (curMode === "matrix") {
      const colStep = tier === "eco" ? 30 : 22;
      const colCount = Math.min(72, Math.max(18, Math.floor(width / colStep)));
      const cols: MatrixColumn[] = [];
      for (let i = 0; i < colCount; i++) {
        cols.push({
          x: (i + 0.5) * (width / colCount),
          y: Math.random() * height,
          speed: 75 + Math.random() * 145,
          length: 7 + Math.floor(Math.random() * 11),
          seed: Math.floor(Math.random() * MATRIX_GLYPHS.length),
        });
      }
      matrixRef.current = cols;
    } else if (curMode === "stars") {
      for (let i = 0; i < cfg.starCount; i++) {
        const bx = Math.random() * width;
        const by = Math.random() * height;
        points.push({
          baseX: bx,
          baseY: by,
          x: bx,
          y: by,
          vx: (Math.random() - 0.5) * 6,
          vy: (Math.random() - 0.5) * 6,
          phase: Math.random() * Math.PI * 2,
          speed: 1.2 + Math.random() * 2.2,
          radius: 0.4 + Math.random() * 0.9, // depth parallax factor
          nodeSize: 0.9 + Math.random() * 1.9,
        });
      }
    } else if (curMode === "neural") {
      for (let i = 0; i < cfg.neuralCount; i++) {
        const bx = Math.random() * width;
        const by = Math.random() * height;
        points.push({
          baseX: bx,
          baseY: by,
          x: bx,
          y: by,
          vx: (Math.random() - 0.5) * 24,
          vy: (Math.random() - 0.5) * 24,
          phase: Math.random() * Math.PI * 2,
          speed: 0.7 + Math.random() * 1.1,
          nodeSize: 2.2 + Math.random() * 2.8,
        });
      }
    } else if (curMode === "quantum") {
      const ribbonCount = tier === "eco" ? 7 : 10;
      const cols = tier === "eco" ? 20 : 26;
      for (let r = 0; r < ribbonCount; r++) {
        const baseY = height * (0.14 + (r / Math.max(1, ribbonCount - 1)) * 0.76);
        for (let c = 0; c <= cols; c++) {
          const baseX = (c / cols) * (width + 80) - 40;
          points.push({
            baseX,
            baseY,
            x: baseX,
            y: baseY,
            vx: 0,
            vy: 0,
            phase: c * 0.35 + r * 0.65,
            speed: 1.0 + (r % 3) * 0.25,
            radius: r,
            angle: cols + 1,
          });
        }
      }
    } else if (curMode === "vortex") {
      const centerX = width / 2;
      const centerY = height / 2;
      const rings = cfg.ringCount;
      const maxRadius = Math.hypot(width, height) * 0.62;

      points.push({
        baseX: centerX,
        baseY: centerY,
        x: centerX,
        y: centerY,
        vx: 0,
        vy: 0,
        phase: 0,
        speed: 1,
        radius: 0,
        angle: 0,
      });

      const ringStarts: number[] = [0];
      const ringCounts: number[] = [1];

      for (let r = 1; r <= rings; r++) {
        const radius = (r / rings) * maxRadius;
        const pointsInRing = Math.min(26, Math.max(8, r * 4));
        ringStarts.push(points.length);
        ringCounts.push(pointsInRing);

        for (let a = 0; a < pointsInRing; a++) {
          const baseAngle = (a / pointsInRing) * Math.PI * 2 + r * 0.42;
          const bx = centerX + Math.cos(baseAngle) * radius;
          const by = centerY + Math.sin(baseAngle) * radius;
          points.push({
            baseX: bx,
            baseY: by,
            x: bx,
            y: by,
            vx: 0,
            vy: 0,
            phase: (r + a) * 0.5,
            speed: 0.9,
            radius,
            angle: baseAngle,
          });
        }
      }

      const firstStart = ringStarts[1];
      const firstCount = ringCounts[1];
      for (let a = 0; a < firstCount; a++) {
        polygons.push({
          indices: [0, firstStart + a, firstStart + ((a + 1) % firstCount)],
          colorSeed: a / firstCount,
        });
      }

      for (let r = 2; r <= rings; r++) {
        const outerStart = ringStarts[r];
        const outerCount = ringCounts[r];
        const innerStart = ringStarts[r - 1];
        const innerCount = ringCounts[r - 1];
        for (let a = 0; a < outerCount; a++) {
          const o1 = outerStart + a;
          const o2 = outerStart + ((a + 1) % outerCount);
          const i1 = innerStart + (Math.floor((a / outerCount) * innerCount) % innerCount);
          const i2 = innerStart + (Math.floor(((a + 1) / outerCount) * innerCount) % innerCount);
          polygons.push({ indices: [o1, o2, i1], colorSeed: (a % 6) / 6 });
          if (i1 !== i2) {
            polygons.push({ indices: [o2, i2, i1], colorSeed: ((a + 3) % 6) / 6 });
          }
        }
      }
    } else if (curMode === "hexagons") {
      const baseHexSize = Math.max(52, Math.min(width, height) / 11.5);
      const hexSize = baseHexSize * cfg.hexMult;
      const hexWidth = hexSize * Math.sqrt(3);
      const hexHeight = hexSize * 1.5;
      const cols = Math.min(cfg.maxCols + 2, Math.ceil(width / hexWidth) + 2);
      const rows = Math.min(cfg.maxRows + 2, Math.ceil(height / hexHeight) + 2);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const xOffset = r % 2 === 1 ? hexWidth / 2 : 0;
          const centerX = c * hexWidth + xOffset;
          const centerY = r * hexHeight;
          const startIdx = points.length;

          for (let i = 0; i < 6; i++) {
            const angle = (Math.PI / 180) * (60 * i - 30);
            const px = centerX + hexSize * 0.9 * Math.cos(angle);
            const py = centerY + hexSize * 0.9 * Math.sin(angle);
            points.push({
              baseX: px,
              baseY: py,
              x: px,
              y: py,
              vx: 0,
              vy: 0,
              phase: r * 0.6 + c * 0.4,
              speed: 0.9,
            });
          }

          polygons.push({
            indices: [
              startIdx, startIdx + 1, startIdx + 2,
              startIdx + 3, startIdx + 4, startIdx + 5,
            ],
            colorSeed: Math.random(),
          });
        }
      }
    } else {
      const isShards = curMode === "shards";
      const baseStep = isShards ? 132 : 126;
      const stepSize = Math.max(66, baseStep * cfg.stepMult);
      const cols = Math.min(cfg.maxCols, Math.max(6, Math.floor(width / stepSize)));
      const rows = Math.min(cfg.maxRows, Math.max(5, Math.floor(height / stepSize)));
      const stepX = width / cols;
      const stepY = height / rows;

      for (let r = 0; r <= rows; r++) {
        for (let c = 0; c <= cols; c++) {
          const isBorder = r === 0 || r === rows || c === 0 || c === cols;
          const jitterFactor = isShards ? 0.96 : 0.66;
          const jitterX = isBorder ? 0 : (Math.random() - 0.5) * stepX * jitterFactor;
          const jitterY = isBorder ? 0 : (Math.random() - 0.5) * stepY * jitterFactor;
          const baseX = c * stepX + jitterX;
          const baseY = r * stepY + jitterY;

          points.push({
            baseX,
            baseY,
            x: baseX,
            y: baseY,
            vx: 0,
            vy: 0,
            phase: Math.random() * Math.PI * 2,
            speed: 0.75 + Math.random() * 0.75,
          });
        }
      }

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i1 = r * (cols + 1) + c;
          const i2 = i1 + 1;
          const i3 = (r + 1) * (cols + 1) + c;
          const i4 = i3 + 1;

          const shrinkVal = isShards ? 0.74 + Math.random() * 0.14 : 1;
          const skipSome = isShards && Math.random() < 0.18;

          if ((r + c) % 2 === 0) {
            polygons.push({ indices: [i1, i2, i3], colorSeed: Math.random(), shrink: shrinkVal });
            if (!skipSome) {
              polygons.push({ indices: [i2, i4, i3], colorSeed: Math.random(), shrink: shrinkVal });
            }
          } else {
            polygons.push({ indices: [i1, i4, i3], colorSeed: Math.random(), shrink: shrinkVal });
            if (!skipSome) {
              polygons.push({ indices: [i1, i2, i4], colorSeed: Math.random(), shrink: shrinkVal });
            }
          }
        }
      }
    }

    pointsRef.current = points;
    polygonsRef.current = polygons;

    publishCanvasTelemetry({
      fps: pausedRef.current ? 0 : 60,
      vertexCount: points.length,
      polygonCount: polygons.length || points.length,
      paused: pausedRef.current,
      ecoActive: tier === "eco",
    });
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    initGeometry(canvas.width, canvas.height, tierRef.current);
  }, [mode, resetSignal, initGeometry]);

  // Main optimized render loop with automatic silent performance scaling
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);
    let resizeTimer: ReturnType<typeof setTimeout> | null = null;

    // Automatic hardware tier selection (zero manual controls needed!)
    const cores = navigator.hardwareConcurrency ?? 8;
    const isLowSpec = width < 768 || cores <= 4;
    tierRef.current = isLowSpec ? "eco" : "standard";

    initGeometry(width, height, tierRef.current);
    initRain(width, height, tierRef.current);

    const spawnBurst = (cx: number, cy: number, celebratory: boolean) => {
      ringsRef.current.push({
        x: cx,
        y: cy,
        radius: 10,
        maxRadius: celebratory ? 460 : 320,
        alpha: 0.78,
        hueShift: celebratory ? 65 : 0,
      });

      // Blast nearby falling 3D shapes (and detect direct hit on Rare Easter Egg crystal!)
      let hitRare = false;
      const rain = rainRef.current;
      for (let i = 0; i < rain.length; i++) {
        const s = rain[i];
        const dx = s.x - cx;
        const dy = s.y - cy;
        const distSq = dx * dx + dy * dy;
        const hitRadius = s.baseScale * s.z * 1.45;
        if (s.pattern === "rare" && distSq < hitRadius * hitRadius) {
          hitRare = true;
          const hasOtherRare = rain.some((r, idx) => idx !== i && r.pattern === "rare");
          rain[i] = createRainShape(width, -110, !hasOtherRare);
          window.dispatchEvent(new Event("canvas-rare-catch"));
          continue;
        }
        if (distSq < 280 * 280 && distSq > 1) {
          const dist = Math.sqrt(distSq);
          const impulse = (1 - dist / 280) * (celebratory ? 270 : 190);
          s.vx += (dx / dist) * impulse;
          s.vy += (dy / dist) * impulse * 0.65;
          s.vrx += (Math.random() - 0.5) * 4.5;
          s.vry += (Math.random() - 0.5) * 4.5;
        }
      }

      const superBurst = celebratory || hitRare;

      // Push nearby mesh vertices
      const pts = pointsRef.current;
      const blastR = superBurst ? 310 : 220;
      const blastRSq = blastR * blastR;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const dx = p.x - cx;
        const dy = p.y - cy;
        const distSq = dx * dx + dy * dy;
        if (distSq < blastRSq && distSq > 1) {
          const dist = Math.sqrt(distSq);
          const force = (1 - dist / blastR) * (superBurst ? 290 : 195);
          p.vx += (dx / dist) * force;
          p.vy += (dy / dist) * force;
        }
      }

      // Low-poly prism burst particles
      const count = superBurst ? 28 : 16;
      const baseHue = liveColorRef.current.hueBase;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
        const speed = (superBurst ? 115 : 75) + Math.random() * (superBurst ? 245 : 165);
        burstsRef.current.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - (superBurst ? 50 : 22),
          size: 4.5 + Math.random() * 6,
          angle: Math.random() * Math.PI * 2,
          vAngle: (Math.random() - 0.5) * 8,
          life: 0,
          maxLife: 0.65 + Math.random() * 0.45,
          hue: superBurst
            ? (baseHue + i * 24) % 360
            : (baseHue + (Math.random() - 0.5) * 55 + 360) % 360,
        });
      }
      if (burstsRef.current.length > 90) {
        burstsRef.current = burstsRef.current.slice(-90);
      }
    };

    const isInteractiveControl = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      return Boolean(target.closest("button, a, input, textarea, select, [role='button']"));
    };

    let autoEcoLocked = false;
    const handleResize = () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (!canvas) return;
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
        if (!autoEcoLocked) {
          tierRef.current = width < 768 || cores <= 4 ? "eco" : "standard";
        }
        initGeometry(width, height, tierRef.current);
        initRain(width, height, tierRef.current);
      }, 140);
    };

    let holdStartTime = 0;
    let blackHoleCharge = 0;
    let lastActivityTime = performance.now();
    let isIdleShower = false;
    let idleFade = 0;

    const markActive = () => {
      lastActivityTime = performance.now();
      if (isIdleShower) {
        isIdleShower = false;
        window.dispatchEvent(new CustomEvent("canvas-idle-change", { detail: { idle: false } }));
      }
    };

    const getStarScreenPos = (idx: number) => {
      const node = NB_STAR_NODES[idx];
      const boxW = Math.min(760, width * 0.84);
      const boxH = Math.min(390, height * 0.56);
      const left = (width - boxW) * 0.5;
      const top = Math.max(108, (height - boxH) * 0.48);
      return {
        x: left + node.nx * boxW,
        y: top + node.ny * boxH,
      };
    };

    const getBgStarPos = (p: Point, curScrollY: number) => ({
      x: p.x,
      y: ((p.y - curScrollY * 0.26 * (p.radius ?? 0.8)) % height + height) % height,
    });

    const emitArcadeUpdate = () => {
      const st = arcadeStateRef.current;
      window.dispatchEvent(
        new CustomEvent<ArcadeUpdateDetail>("canvas-arcade-update", {
          detail: {
            game: activeGameRef.current,
            score: st.score,
            best: st.best,
            timeLeft: Math.max(0, Math.ceil(st.timeLeft)),
            combo: st.combo,
            wave: st.wave,
            progress: st.starStep,
            total: NB_STAR_NODES.length,
            customLinks: customStarLinksRef.current.length,
            finished: st.finished,
          },
        })
      );
    };

    const addDefenderScore = (x: number, y: number, basePts: number, gold: boolean, customLabel?: string) => {
      const st = arcadeStateRef.current;
      st.combo += 1;
      const mult = Math.min(5, 1 + Math.floor(st.combo / 3));
      const pts = basePts * mult;
      st.score += pts;
      if (st.score > st.best) {
        st.best = st.score;
        try {
          window.localStorage.setItem("nati_arcade_defender_best", String(st.best));
        } catch {
          // ignore
        }
      }
      floatScoresRef.current.push({
        x,
        y,
        text: customLabel || (mult > 1 ? `+${pts} x${mult}` : `+${pts}`),
        life: 0,
        maxLife: 0.8,
        gold: gold || mult >= 3,
      });
    };

    const handleArcadeShot = (cx: number, cy: number) => {
      const game = activeGameRef.current;
      const st = arcadeStateRef.current;

      if (game === "defender") {
        if (st.finished) return;
        let hitAny = false;

        // 1. Check ALL falling 3D polyhedra on screen! (Rare Crystal = EMP Screen Clear!)
        const rain = rainRef.current;
        for (let i = 0; i < rain.length; i++) {
          const s = rain[i];
          const dx = s.x - cx;
          const dy = s.y - cy;
          const hitR = Math.max(26, s.baseScale * s.z * 1.15);
          if (dx * dx + dy * dy <= hitR * hitR) {
            hitAny = true;
            const sx = s.x;
            const sy = s.y;
            const wasRare = s.pattern === "rare";
            const wasNested = s.pattern === "nested";

            const hasOtherRare = rain.some((r, idx) => idx !== i && r.pattern === "rare");
            rain[i] = createRainShape(width, -90, wasRare && !hasOtherRare);

            if (wasRare) {
              // RAINBOW CRYSTAL EMP SHOCKWAVE — clears & scores all nearby targets & shapes!
              let empBonus = 60;
              const targets = defenderTargetsRef.current;
              for (let k = targets.length - 1; k >= 0; k--) {
                const tk = targets[k];
                if (Math.hypot(tk.x - sx, tk.y - sy) < 420) {
                  empBonus += tk.gold ? 30 : 15;
                  spawnBurst(tk.x, tk.y, true);
                  targets.splice(k, 1);
                }
              }
              for (let r = 0; r < 3; r++) {
                ringsRef.current.push({
                  x: sx,
                  y: sy,
                  radius: 16 + r * 24,
                  maxRadius: 480 + r * 80,
                  alpha: 0.9,
                  hueShift: r * 70,
                });
              }
              addDefenderScore(sx, sy, empBonus, true, `⚡ EMP +${empBonus}!`);
              spawnBurst(sx, sy, true);
            } else {
              addDefenderScore(sx, sy, wasNested ? 25 : 15, wasNested);
              spawnBurst(sx, sy, wasNested);
            }
            break;
          }
        }

        // 2. Check dedicated Arcade Targets
        if (!hitAny) {
          const targets = defenderTargetsRef.current;
          for (let i = targets.length - 1; i >= 0; i--) {
            const t = targets[i];
            const dx = t.x - cx;
            const dy = t.y - cy;
            const hitR = t.r + 22;
            if (dx * dx + dy * dy <= hitR * hitR) {
              hitAny = true;
              addDefenderScore(t.x, t.y, t.gold ? 30 : 10, t.gold);
              spawnBurst(t.x, t.y, t.gold);
              targets.splice(i, 1);
              break;
            }
          }
        }

        if (!hitAny) st.combo = 0;

        lasersRef.current.push({
          x1: width * 0.5,
          y1: height - 26,
          x2: cx,
          y2: cy,
          life: 0,
          maxLife: 0.17,
          hit: hitAny,
        });
        emitArcadeUpdate();
      } else if (game === "stars") {
        // 1. Check pulsing NB Anchor Star first
        if (!st.finished && st.starStep < NB_STAR_NODES.length) {
          const target = getStarScreenPos(st.starStep);
          const dx = target.x - cx;
          const dy = target.y - cy;
          if (dx * dx + dy * dy <= 50 * 50) {
            st.starStep += 1;
            selectedBgStarRef.current = null;
            spawnBurst(target.x, target.y, st.starStep === NB_STAR_NODES.length);
            if (st.starStep >= NB_STAR_NODES.length) {
              st.finished = true;
              for (let k = 0; k < 4; k++) {
                setTimeout(() => {
                  spawnBurst(
                    width * (0.24 + k * 0.18),
                    height * (0.28 + (k % 2) * 0.22),
                    true
                  );
                }, k * 140);
              }
            }
            emitArcadeUpdate();
            return;
          }
        }

        // 2. Free Interactive Starfield Sandbox — click ANY background stars to weave constellations!
        const pts = pointsRef.current;
        const curScrollY = window.scrollY || 0;
        let closestIdx = -1;
        let bestDistSq = 46 * 46;
        for (let i = 0; i < pts.length; i++) {
          const pos = getBgStarPos(pts[i], curScrollY);
          const dx = pos.x - cx;
          const dy = pos.y - cy;
          const dSq = dx * dx + dy * dy;
          if (dSq < bestDistSq) {
            bestDistSq = dSq;
            closestIdx = i;
          }
        }

        if (closestIdx >= 0) {
          const prevIdx = selectedBgStarRef.current;
          const hitPos = getBgStarPos(pts[closestIdx], curScrollY);
          if (prevIdx !== null && prevIdx !== closestIdx) {
            const exists = customStarLinksRef.current.some(
              (l) =>
                (l.a === prevIdx && l.b === closestIdx) ||
                (l.a === closestIdx && l.b === prevIdx)
            );
            if (!exists) {
              customStarLinksRef.current.push({
                a: prevIdx,
                b: closestIdx,
                pulse: Math.random(),
              });
            }
            spawnBurst(hitPos.x, hitPos.y, false);
            selectedBgStarRef.current = closestIdx;
            emitArcadeUpdate();
          } else {
            selectedBgStarRef.current = closestIdx;
            ringsRef.current.push({
              x: hitPos.x,
              y: hitPos.y,
              radius: 6,
              maxRadius: 55,
              alpha: 0.75,
              hueShift: 25,
            });
          }
        } else {
          // Click empty sky to lift pen and start a separate constellation!
          selectedBgStarRef.current = null;
        }
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      markActive();
      mouseRef.current.x = e.clientX;
      mouseRef.current.y = e.clientY;
      mouseRef.current.active = true;

      if (effectsRef.current.cursorTrail && !pausedRef.current) {
        trailRef.current.push({
          x: e.clientX + (Math.random() - 0.5) * 6,
          y: e.clientY + (Math.random() - 0.5) * 6,
          vx: (Math.random() - 0.5) * 26,
          vy: (Math.random() - 0.5) * 26 - 10,
          size: 2.2 + Math.random() * 2.4,
          life: 0,
          maxLife: 0.42 + Math.random() * 0.22,
          hue: (liveColorRef.current.hueBase + (Math.random() - 0.5) * 45 + 360) % 360,
        });
        if (trailRef.current.length > 55) {
          trailRef.current = trailRef.current.slice(-55);
        }
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      markActive();
      if (isInteractiveControl(e.target)) return;
      mouseRef.current.x = e.clientX;
      mouseRef.current.y = e.clientY;
      mouseRef.current.active = true;

      if (activeGameRef.current === "defender" || activeGameRef.current === "stars") {
        handleArcadeShot(e.clientX, e.clientY);
        return;
      }

      mouseRef.current.down = true;
      holdStartTime = performance.now();
      blackHoleCharge = 0;
    };

    const handlePointerUp = () => {
      if (mouseRef.current.down && blackHoleCharge >= 0.48) {
        // #6 — SUPERNOVA RELEASE after charging the Black Hole!
        const cx = mouseRef.current.x;
        const cy = mouseRef.current.y;
        for (let r = 0; r < 3; r++) {
          ringsRef.current.push({
            x: cx,
            y: cy,
            radius: 14 + r * 26,
            maxRadius: 520 + r * 95,
            alpha: 0.92,
            hueShift: r * 55,
          });
        }
        spawnBurst(cx, cy, true);
        spawnBurst(cx + 12, cy - 10, true);
        window.dispatchEvent(new Event("canvas-supernova"));
      }
      mouseRef.current.down = false;
      holdStartTime = 0;
      blackHoleCharge = 0;
    };

    const handlePointerLeave = () => {
      mouseRef.current.active = false;
      mouseRef.current.down = false;
      holdStartTime = 0;
      blackHoleCharge = 0;
    };

    const handleClick = (e: MouseEvent) => {
      markActive();
      if (isInteractiveControl(e.target)) return;
      if (activeGameRef.current === "defender" || activeGameRef.current === "stars") return;
      spawnBurst(e.clientX, e.clientY, false);
    };

    const handleDblClick = (e: MouseEvent) => {
      markActive();
      if (isInteractiveControl(e.target)) return;
      if (activeGameRef.current === "defender" || activeGameRef.current === "stars") return;
      spawnBurst(e.clientX, e.clientY, true);
    };

    const handleScrollActivity = () => markActive();
    const handleKeyActivity = () => markActive();

    const handleAvatarBurst = (e: Event) => {
      const detail = (e as CustomEvent<{ x: number; y: number; celebratory?: boolean }>).detail;
      if (detail) {
        spawnBurst(detail.x, detail.y, Boolean(detail.celebratory));
      }
    };

    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null) return;
      gyroRef.current.nx = Math.min(1, Math.max(0, (e.gamma + 40) / 80));
      gyroRef.current.ny = Math.min(1, Math.max(0, (e.beta - 10) / 70));
      gyroRef.current.active = true;
    };

    window.addEventListener("resize", handleResize, { passive: true });
    window.addEventListener("scroll", handleScrollActivity, { passive: true });
    window.addEventListener("keydown", handleKeyActivity, { passive: true });
    window.addEventListener("canvas-avatar-burst", handleAvatarBurst);
    if (interactive) {
      window.addEventListener("pointermove", handlePointerMove, { passive: true });
      window.addEventListener("pointerdown", handlePointerDown, { passive: true });
      window.addEventListener("pointerup", handlePointerUp, { passive: true });
      window.addEventListener("pointerleave", handlePointerLeave, { passive: true });
      window.addEventListener("click", handleClick, { passive: true });
      window.addEventListener("dblclick", handleDblClick, { passive: true });
      window.addEventListener("deviceorientation", handleOrientation, { passive: true });
    }

    let lastTime = performance.now();
    let frameCount = 0;
    let lastFpsUpdate = lastTime;
    let lastAccentSync = lastTime;
    let nextCometTime = lastTime + 9000 + Math.random() * 10000;
    let dynamicHue = liveColorRef.current.hueBase;
    let lowFpsStreak = 0;
    let smoothScrollRatio = 0;
    let prevSmoothScrollRatio = 0;
    let hidden = document.visibilityState === "hidden";

    const handleVisibility = () => {
      hidden = document.visibilityState === "hidden";
      if (!hidden) {
        lastTime = performance.now();
        frameCount = 0;
        lastFpsUpdate = lastTime;
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    // Helper: draw one 3D polyhedron with custom scale & visual pattern
    const projectAndDrawPoly = (
      cx: number,
      cy: number,
      rx: number,
      ry: number,
      rz: number,
      scale: number,
      kind: PolyKind,
      cr: number,
      cg: number,
      cb: number,
      fillFaces: boolean,
      dashed: boolean,
      edgeAlpha: number,
      lineW: number
    ) => {
      const verts = POLY_VERTS[kind];
      const edges = POLY_EDGES[kind];
      const faces = POLY_FACES[kind];
      const cosX = Math.cos(rx), sinX = Math.sin(rx);
      const cosY = Math.cos(ry), sinY = Math.sin(ry);
      const cosZ = Math.cos(rz), sinZ = Math.sin(rz);

      const projX: number[] = new Array(verts.length);
      const projY: number[] = new Array(verts.length);
      const rotZ: number[] = new Array(verts.length);

      for (let v = 0; v < verts.length; v++) {
        const [vx, vy, vz] = verts[v];
        const y1 = vy * cosX - vz * sinX;
        const z1 = vy * sinX + vz * cosX;
        const x2 = vx * cosY + z1 * sinY;
        const z2 = -vx * sinY + z1 * cosY;
        const x3 = x2 * cosZ - y1 * sinZ;
        const y3 = x2 * sinZ + y1 * cosZ;
        const pScale = 3.4 / (3.4 + z2 * 0.42);
        projX[v] = cx + x3 * scale * pScale;
        projY[v] = cy + y3 * scale * pScale;
        rotZ[v] = z2;
      }

      if (fillFaces && !wireframeRef.current) {
        const sortedFaces = faces
          .map((f) => {
            let avgZ = 0;
            for (let k = 0; k < f.length; k++) avgZ += rotZ[f[k]];
            return { f, avgZ: avgZ / f.length };
          })
          .sort((a, b) => a.avgZ - b.avgZ);

        for (let fi = 0; fi < sortedFaces.length; fi++) {
          const { f, avgZ } = sortedFaces[fi];
          const shade = Math.max(0.06, Math.min(0.3, 0.14 + avgZ * 0.11));
          ctx.fillStyle = `rgba(${cr},${cg},${cb},${shade.toFixed(2)})`;
          ctx.beginPath();
          ctx.moveTo(projX[f[0]], projY[f[0]]);
          for (let k = 1; k < f.length; k++) {
            ctx.lineTo(projX[f[k]], projY[f[k]]);
          }
          ctx.closePath();
          ctx.fill();
        }
      }

      if (dashed) ctx.setLineDash([4, 4]);
      ctx.lineWidth = lineW;
      ctx.strokeStyle = `rgba(${cr},${cg},${cb},${edgeAlpha.toFixed(2)})`;
      ctx.beginPath();
      for (let e = 0; e < edges.length; e++) {
        const [a, b] = edges[e];
        ctx.moveTo(projX[a], projY[a]);
        ctx.lineTo(projX[b], projY[b]);
      }
      ctx.stroke();
      if (dashed) ctx.setLineDash([]);
    };

    const drawMixed3DRain = (
      dt: number,
      lc: LiveColorState,
      isPaused: boolean,
      scrollParallax: number
    ) => {
      const shapes = rainRef.current;
      const r1 = lc.strokeRgb[0] | 0;
      const g1 = lc.strokeRgb[1] | 0;
      const b1 = lc.strokeRgb[2] | 0;
      const r2 = lc.altRgb[0] | 0;
      const g2 = lc.altRgb[1] | 0;
      const b2 = lc.altRgb[2] | 0;
      const mouse = mouseRef.current;

      for (let i = 0; i < shapes.length; i++) {
        const s = shapes[i];
        if (!isPaused) {
          if (mouse.down) {
            const dx = mouse.x - s.x;
            const dy = mouse.y - s.y;
            const dSq = dx * dx + dy * dy;
            if (dSq < 340 * 340 && dSq > 400) {
              const d = Math.sqrt(dSq);
              s.vx += (dx / d) * 185 * dt;
              s.vy += (dy / d) * 185 * dt;
            }
          }

          s.vx *= Math.pow(0.96, dt * 60);
          s.vy = lerp(s.vy, 20 + s.z * 16, Math.min(1, dt * 1.4));
          s.vrx = lerp(s.vrx, Math.sign(s.vrx || 1) * 0.55, Math.min(1, dt * 1.2));
          s.vry = lerp(s.vry, Math.sign(s.vry || 1) * 0.55, Math.min(1, dt * 1.2));

          // #4 — Kinetic 3D depth parallax & spin reaction to page scroll!
          s.x += s.vx * dt;
          s.y += s.vy * dt - scrollParallax * s.z * 0.48;
          s.rx += (s.vrx + scrollParallax * 0.015) * dt;
          s.ry += (s.vry - scrollParallax * 0.012) * dt;
          s.rz += s.vrz * dt;
          if (s.pattern === "rare") s.rareHue = (s.rareHue + dt * 95) % 360;

          const pad = 95;
          if (s.y > height + pad) {
            const hasOtherRare = shapes.some((r, idx) => idx !== i && r.pattern === "rare");
            shapes[i] = createRainShape(width, -pad, !hasOtherRare && Math.random() < 0.45);
            continue;
          } else if (s.y < -pad * 1.5) {
            s.y = height + pad * 0.5;
          }
          if (s.x < -pad) s.x = width + pad * 0.8;
          else if (s.x > width + pad) s.x = -pad * 0.8;
        }

        const scale = s.baseScale * s.z;
        const edgeAlpha = Math.min(0.92, 0.44 + s.z * 0.34);
        const lineW = s.z > 1.05 ? 1.5 : 1.15;

        if (s.pattern === "rare") {
          // Rare Prismatic Easter Egg Crystal: shifting rainbow hue + collectible halo + inner gem!
          const [rr, rg, rb] = hslToRgb(s.rareHue, 92, 64);
          const [ir, ig, ib] = hslToRgb((s.rareHue + 120) % 360, 94, 70);
          ctx.strokeStyle = `rgba(${rr},${rg},${rb},0.35)`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(s.x, s.y, scale * 1.12, 0, Math.PI * 2);
          ctx.stroke();

          projectAndDrawPoly(
            s.x, s.y, s.rx, s.ry, s.rz, scale, 3,
            rr, rg, rb, true, false, 0.96, 1.75
          );
          projectAndDrawPoly(
            s.x, s.y, -s.rx * 1.6, -s.ry * 1.6, s.rz, scale * 0.48, 1,
            ir, ig, ib, true, false, 0.92, 1.25
          );
        } else if (s.pattern === "nested") {
          // Special Nested Pattern: outer cube shell + glowing inner spinning diamond!
          const cr = s.tintAlt ? r2 : r1;
          const cg = s.tintAlt ? g2 : g1;
          const cb = s.tintAlt ? b2 : b1;
          projectAndDrawPoly(
            s.x, s.y, s.rx, s.ry, s.rz, scale, 2,
            cr, cg, cb, false, false, edgeAlpha * 0.85, lineW
          );
          projectAndDrawPoly(
            s.x, s.y, -s.rx * 1.5, s.ry * 1.5, -s.rz, scale * 0.48, 1,
            r2, g2, b2, true, false, Math.min(0.95, edgeAlpha + 0.15), 1.15
          );
        } else {
          const cr = s.tintAlt ? r2 : r1;
          const cg = s.tintAlt ? g2 : g1;
          const cb = s.tintAlt ? b2 : b1;
          projectAndDrawPoly(
            s.x, s.y, s.rx, s.ry, s.rz, scale, s.kind,
            cr, cg, cb,
            s.pattern === "filled",
            s.pattern === "dashed",
            edgeAlpha,
            lineW
          );
        }
      }
    };

    const render = (time: number) => {
      rafRef.current = requestAnimationFrame(render);
      if (hidden) return;

      const isPaused = pausedRef.current;
      const dt = Math.min((time - lastTime) / 1000, 0.05);
      lastTime = time;
      frameCount++;

      // 1. Telemetry & Silent Adaptive Performance Governor
      if (time - lastFpsUpdate >= 1000) {
        const measuredFps = isPaused ? 0 : frameCount;
        publishCanvasTelemetry({
          fps: measuredFps,
          vertexCount: pointsRef.current.length,
          polygonCount: polygonsRef.current.length || pointsRef.current.length,
          paused: isPaused,
          ecoActive: tierRef.current === "eco",
        });

        // Silently scale down to eco tier if FPS stays under 34 on slower PCs
        if (!isPaused && tierRef.current === "standard") {
          if (measuredFps > 0 && measuredFps < 34) {
            lowFpsStreak++;
            if (lowFpsStreak >= 2) {
              autoEcoLocked = true;
              tierRef.current = "eco";
              initGeometry(width, height, "eco");
              initRain(width, height, "eco");
            }
          } else {
            lowFpsStreak = 0;
          }
        }

        frameCount = 0;
        lastFpsUpdate = time;
      }

      // 2. Smooth Liquid Color Morphing & Dynamic Color Flow
      const lc = liveColorRef.current;
      const isDynamicFlow = dynamicColorsRef.current;
      const curPalette = paletteRef.current;
      const targetSpec = PALETTE_THEMES[curPalette] ?? PALETTE_THEMES.emerald;
      const morphT = Math.min(1, dt * 4.2);

      if (isDynamicFlow) {
        if (!isPaused) dynamicHue = (dynamicHue + dt * 15) % 360;
        const primaryRgb = hslToRgb(dynamicHue, 76, 52);
        const secondaryRgb = hslToRgb((dynamicHue + 48) % 360, 78, 56);
        lc.hueBase = lerpHue(lc.hueBase, dynamicHue, morphT);
        lc.hueSpread = lerp(lc.hueSpread, 42, morphT);
        lc.satBase = lerp(lc.satBase, 34, morphT);
        lc.satLightBoost = lerp(lc.satLightBoost, 48, morphT);
        for (let c = 0; c < 3; c++) {
          lc.strokeRgb[c] = lerp(lc.strokeRgb[c], primaryRgb[c], morphT);
          lc.altRgb[c] = lerp(lc.altRgb[c], secondaryRgb[c], morphT);
          lc.glowRgb[c] = lerp(lc.glowRgb[c], primaryRgb[c], morphT);
        }

        if (!isPaused && time - lastAccentSync >= 160) {
          applySiteAccent(
            [lc.strokeRgb[0] | 0, lc.strokeRgb[1] | 0, lc.strokeRgb[2] | 0],
            [lc.altRgb[0] | 0, lc.altRgb[1] | 0, lc.altRgb[2] | 0]
          );
          lastAccentSync = time;
        }
      } else {
        dynamicHue = lc.hueBase;
        lc.hueBase = lerpHue(lc.hueBase, targetSpec.hueBase, morphT);
        lc.hueSpread = lerp(lc.hueSpread, targetSpec.hueSpread, morphT);
        lc.satBase = lerp(lc.satBase, targetSpec.satBase, morphT);
        lc.satLightBoost = lerp(lc.satLightBoost, targetSpec.satLightBoost, morphT);
        for (let c = 0; c < 3; c++) {
          lc.strokeRgb[c] = lerp(lc.strokeRgb[c], targetSpec.strokeRgb[c], morphT);
          lc.altRgb[c] = lerp(lc.altRgb[c], targetSpec.altRgb[c], morphT);
          lc.glowRgb[c] = lerp(lc.glowRgb[c], targetSpec.glowRgb[c], morphT);
        }
      }

      const curMode = modeRef.current;
      const isWire = wireframeRef.current;
      const activeEffects = effectsRef.current;
      const points = pointsRef.current;
      const polygons = polygonsRef.current;
      const mouse = mouseRef.current;
      const timeSec = time * 0.001;

      if (activeEffects.motionSmear && !isPaused) {
        ctx.fillStyle = "rgba(9, 9, 11, 0.22)";
        ctx.fillRect(0, 0, width, height);
      } else {
        ctx.clearRect(0, 0, width, height);
      }

      // REVOLUTIONARY ZERO-FLICKER SCROLL: Silky Damped 3D Camera Angle + Liquid Mirror-River Horizon!
      const scrollY = window.scrollY || 0;
      const docSpan = Math.max(1, document.documentElement.scrollHeight - height);
      const targetScrollRatio = Math.min(1, Math.max(0, scrollY / docSpan));
      prevSmoothScrollRatio = smoothScrollRatio;
      smoothScrollRatio += (targetScrollRatio - smoothScrollRatio) * Math.min(1, dt * 4.5);
      const dampedParallax = Math.max(
        -18,
        Math.min(18, (smoothScrollRatio - prevSmoothScrollRatio) * height * 0.45)
      );
      const scrollHueTilt = !isDynamicFlow && curPalette !== "mono" ? smoothScrollRatio * 34 : 0;

      // Update Black Hole long-press charge smoothly (#6)
      if (mouse.down && !isPaused && activeGameRef.current === "none" && holdStartTime > 0) {
        const heldSec = (time - holdStartTime) * 0.001;
        blackHoleCharge = heldSec > 0.35 ? Math.min(1, (heldSec - 0.35) / 1.55) : 0;
      } else {
        blackHoleCharge = 0;
      }

      // Smooth light orbit gently shifting perspective angle as you descend down the page
      const orbitAngle = timeSec * 0.26 + smoothScrollRatio * Math.PI * 1.15;
      let lightX: number;
      let lightY: number;
      if (mouse.active) {
        // Blend subtle scroll perspective shift without snapping
        lightX = lerp(mouse.x, width * (0.5 + Math.cos(orbitAngle) * 0.28), 0.08);
        lightY = lerp(mouse.y, height * (0.22 + smoothScrollRatio * 0.44), 0.08);
      } else if (gyroRef.current.active) {
        lightX = gyroRef.current.nx * width;
        lightY = gyroRef.current.ny * height;
      } else {
        lightX = width * (0.5 + Math.cos(orbitAngle) * 0.3);
        lightY = height * (0.2 + smoothScrollRatio * 0.45 + Math.sin(timeSec * 0.34) * 0.1);
      }

      // Silky gradual chromatic temperature drift across all 8 worlds (zero sudden flashes!)
      let sr = lc.strokeRgb[0] | 0;
      let sg = lc.strokeRgb[1] | 0;
      let sb = lc.strokeRgb[2] | 0;
      let ar = lc.altRgb[0] | 0;
      let ag = lc.altRgb[1] | 0;
      let ab = lc.altRgb[2] | 0;
      if (scrollHueTilt > 0.5) {
        const shiftedPrimary = hslToRgb((lc.hueBase + scrollHueTilt) % 360, 76, 54);
        const shiftedAlt = hslToRgb((lc.hueBase + scrollHueTilt + 42) % 360, 80, 58);
        const mix = smoothScrollRatio * 0.45;
        sr = Math.round(lerp(sr, shiftedPrimary[0], mix));
        sg = Math.round(lerp(sg, shiftedPrimary[1], mix));
        sb = Math.round(lerp(sb, shiftedPrimary[2], mix));
        ar = Math.round(lerp(ar, shiftedAlt[0], mix));
        ag = Math.round(lerp(ag, shiftedAlt[1], mix));
        ab = Math.round(lerp(ab, shiftedAlt[2], mix));
      }

      if (activeEffects.glow) {
        const gr = sr;
        const gg = sg;
        const gb = sb;
        const grad = ctx.createRadialGradient(lightX, lightY, 12, lightX, lightY, 370);
        grad.addColorStop(0, `rgba(${gr},${gg},${gb},0.26)`);
        grad.addColorStop(0.5, `rgba(${gr},${gg},${gb},0.09)`);
        grad.addColorStop(1, `rgba(${gr},${gg},${gb},0)`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }

      const maxLight = Math.max(width, height) * 0.82;
      const invMaxLight = 1 / maxLight;
      const pulseScale = activeEffects.pulse ? 1 + Math.sin(time * 0.0035) * 0.09 : 1;
      const doPulse = activeEffects.pulse;
      const doPixel = activeEffects.pixelate;
      const auroraShift =
        (!isDynamicFlow && curPalette === "aurora" ? Math.sin(timeSec * 0.45) * 45 : 0) +
        scrollHueTilt;
      const glowBoost = activeEffects.glow ? 0.25 : 0;

      // MODE 0A: CYBER MATRIX CODE RAIN
      if (curMode === "matrix") {
        const cols = matrixRef.current;
        const fontSize = tierRef.current === "eco" ? 15 : 14;
        ctx.font = `600 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
        ctx.textAlign = "center";

        for (let i = 0; i < cols.length; i++) {
          const col = cols[i];
          if (!isPaused) {
            const speedBoost = mouse.down ? 1.85 : 1;
            col.y += col.speed * speedBoost * dt;
            if (col.y - col.length * fontSize > height + 20) {
              col.y = -Math.random() * 140;
              col.seed = Math.floor(Math.random() * MATRIX_GLYPHS.length);
            }
          }

          const nearMouse =
            mouse.active && Math.abs(col.x - mouse.x) < 110
              ? 1 - Math.abs(col.x - mouse.x) / 110
              : 0;

          for (let k = 0; k < col.length; k++) {
            const gy = col.y - k * (fontSize + 2);
            if (gy < -fontSize || gy > height + fontSize) continue;
            const glyphIdx =
              (col.seed + k + Math.floor(timeSec * 4 + i)) % MATRIX_GLYPHS.length;
            const ch = MATRIX_GLYPHS[glyphIdx];
            const tailFade = 1 - k / col.length;

            if (k === 0) {
              ctx.fillStyle = `rgba(235,255,248,${(0.75 + nearMouse * 0.25).toFixed(2)})`;
            } else {
              const alpha = tailFade * (0.38 + nearMouse * 0.45 + glowBoost * 0.25);
              ctx.fillStyle = `rgba(${sr},${sg},${sb},${Math.min(0.95, alpha).toFixed(2)})`;
            }
            ctx.fillText(ch, col.x, gy);
          }
        }
        ctx.textAlign = "start";
      }

      // MODE 0B: DEEP STARFIELD & CONSTELLATION MAP
      else if (curMode === "stars") {
        const constellationR = width < 768 ? 135 : 185;
        const constellationRSq = constellationR * constellationR;
        const litStars: { x: number; y: number }[] = [];

        for (let i = 0; i < points.length; i++) {
          const p = points[i];
          const depth = p.radius ?? 0.8;
          if (!isPaused) {
            p.phase += p.speed * dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            if (p.x < 0) p.x += width;
            if (p.x > width) p.x -= width;
            if (p.y < 0) p.y += height;
            if (p.y > height) p.y -= height;
          }

          // Strong vertical parallax with page scroll (true 3D starfield depth!)
          const drawY = ((p.y - scrollY * 0.26 * depth) % height + height) % height;
          const drawX = p.x;
          const twinkle = 0.45 + 0.55 * Math.sin(p.phase);
          const nearCursorSq = mouse.active
            ? (drawX - mouse.x) * (drawX - mouse.x) + (drawY - mouse.y) * (drawY - mouse.y)
            : 999999;

          const starR = (p.nodeSize ?? 1.4) * (doPulse ? pulseScale : 1);
          const isLit = nearCursorSq < constellationRSq;
          ctx.fillStyle = isLit
            ? `rgba(${ar},${ag},${ab},${Math.min(1, 0.72 + twinkle * 0.28).toFixed(2)})`
            : `rgba(${sr},${sg},${sb},${(0.32 + twinkle * 0.52).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(drawX, drawY, isLit ? starR * 1.45 : starR, 0, Math.PI * 2);
          ctx.fill();

          // Draw constellation ray to cursor & gather lit stars for inter-star web
          if (isLit) {
            const distCursor = Math.sqrt(nearCursorSq);
            const alpha = (1 - distCursor / constellationR) * 0.45;
            ctx.strokeStyle = `rgba(${sr},${sg},${sb},${alpha.toFixed(2)})`;
            ctx.lineWidth = 0.85;
            ctx.beginPath();
            ctx.moveTo(drawX, drawY);
            ctx.lineTo(mouse.x, mouse.y);
            ctx.stroke();
            litStars.push({ x: drawX, y: drawY });
          }
        }

        // Complete true constellation web among all stars inside the cursor radius
        if (litStars.length > 1) {
          ctx.lineWidth = 0.75;
          for (let i = 0; i < litStars.length; i++) {
            const a = litStars[i];
            for (let j = i + 1; j < litStars.length; j++) {
              const b = litStars[j];
              const ddx = a.x - b.x;
              const ddy = a.y - b.y;
              const dSq = ddx * ddx + ddy * ddy;
              if (dSq < 130 * 130) {
                const alpha = (1 - Math.sqrt(dSq) / 130) * 0.34;
                ctx.strokeStyle = `rgba(${ar},${ag},${ab},${alpha.toFixed(2)})`;
                ctx.beginPath();
                ctx.moveTo(a.x, a.y);
                ctx.lineTo(b.x, b.y);
                ctx.stroke();
              }
            }
          }
        }
      }

      // MODE A: PURE AI NEURAL NETWORK
      else if (curMode === "neural") {
        const linkDist = width < 768 ? 145 : 190;
        const linkDistSq = linkDist * linkDist;

        if (!isPaused) {
          for (let i = 0; i < points.length; i++) {
            const p = points[i];
            p.phase += p.speed * dt;
            if (mouse.active) {
              const dx = mouse.x - p.x;
              const dy = mouse.y - p.y;
              const dSq = dx * dx + dy * dy;
              if (dSq < 220 * 220 && dSq > 100) {
                const d = Math.sqrt(dSq);
                const dir = mouse.down ? 1 : -0.45;
                p.vx += (dx / d) * dir * 55 * dt;
                p.vy += (dy / d) * dir * 55 * dt;
              }
            }
            p.vx = Math.max(-55, Math.min(55, p.vx * 0.992));
            p.vy = Math.max(-55, Math.min(55, p.vy * 0.992));
            p.x += p.vx * dt;
            p.y += p.vy * dt;

            if (p.x < 10 || p.x > width - 10) p.vx *= -1;
            if (p.y < 10 || p.y > height - 10) p.vy *= -1;
            p.x = Math.max(8, Math.min(width - 8, p.x));
            p.y = Math.max(8, Math.min(height - 8, p.y));
          }
        }

        ctx.lineWidth = isWire ? 1.2 : 1.0;
        for (let i = 0; i < points.length; i++) {
          const pi = points[i];
          for (let j = i + 1; j < points.length; j++) {
            const pj = points[j];
            const dx = pi.x - pj.x;
            const dy = pi.y - pj.y;
            const dSq = dx * dx + dy * dy;
            if (dSq < linkDistSq) {
              const ratio = 1 - Math.sqrt(dSq) / linkDist;
              const midX = (pi.x + pj.x) * 0.5;
              const midY = (pi.y + pj.y) * 0.5;
              const nearLight = Math.max(
                0,
                1 - Math.hypot(midX - lightX, midY - lightY) * invMaxLight
              );
              const alpha = ratio * (0.18 + nearLight * 0.45 + glowBoost * 0.3);
              ctx.strokeStyle = `rgba(${sr},${sg},${sb},${alpha.toFixed(2)})`;
              ctx.beginPath();
              ctx.moveTo(pi.x, pi.y);
              ctx.lineTo(pj.x, pj.y);
              ctx.stroke();

              if (!isPaused && pulsesRef.current.length < 18 && Math.random() < 0.0025) {
                pulsesRef.current.push({
                  fromIdx: i,
                  toIdx: j,
                  t: 0,
                  speed: 0.9 + Math.random() * 1.1,
                });
              }
            }
          }
        }

        const nextPulses: SignalPulse[] = [];
        for (let i = 0; i < pulsesRef.current.length; i++) {
          const pulse = pulsesRef.current[i];
          if (!isPaused) pulse.t += pulse.speed * dt;
          if (pulse.t < 1 && points[pulse.fromIdx] && points[pulse.toIdx]) {
            const a = points[pulse.fromIdx];
            const b = points[pulse.toIdx];
            ctx.fillStyle = `rgba(${ar},${ag},${ab},0.95)`;
            ctx.beginPath();
            ctx.arc(a.x + (b.x - a.x) * pulse.t, a.y + (b.y - a.y) * pulse.t, 2.8, 0, Math.PI * 2);
            ctx.fill();
            nextPulses.push(pulse);
          }
        }
        pulsesRef.current = nextPulses;

        for (let i = 0; i < points.length; i++) {
          const p = points[i];
          const light = Math.max(0, 1 - Math.hypot(p.x - lightX, p.y - lightY) * invMaxLight);
          const r = (p.nodeSize ?? 3) * (doPulse ? pulseScale : 1) * (0.9 + light * 0.55);
          ctx.strokeStyle = `rgba(${ar},${ag},${ab},${(0.2 + light * 0.5).toFixed(2)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r + 3.5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = `rgba(${sr},${sg},${sb},${(0.55 + light * 0.45).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // MODE B: FLOWING 3D ENERGY WAVE RIBBONS
      else if (curMode === "quantum") {
        const stride = points[0]?.angle ?? 27;
        const ribbonCount = stride > 0 ? Math.floor(points.length / stride) : 0;

        for (let r = 0; r < ribbonCount; r++) {
          const start = r * stride;
          const depthRatio = r / Math.max(1, ribbonCount - 1);
          const waveAmp = (24 + depthRatio * 34) * (doPulse ? pulseScale : 1);
          const freq = 0.0045 + depthRatio * 0.0022;
          const speed = 1.45 + depthRatio * 0.9;

          ctx.beginPath();
          for (let c = 0; c < stride; c++) {
            const p = points[start + c];
            if (!p) continue;
            let waveY =
              p.baseY +
              Math.sin(p.baseX * freq + timeSec * speed + r * 0.8) * waveAmp +
              Math.cos(p.baseX * freq * 0.55 - timeSec * (speed * 0.7)) * (waveAmp * 0.45);

            if (mouse.active) {
              const dx = p.baseX - mouse.x;
              const dy = waveY - mouse.y;
              const dSq = dx * dx + dy * dy;
              if (dSq < 250 * 250) {
                const pull = (1 - Math.sqrt(dSq) / 250) * (mouse.down ? -58 : 44);
                waveY += pull;
              }
            }

            if (!isPaused) {
              p.x = p.baseX;
              p.y += (waveY + p.vy * 0.15 - p.y) * Math.min(1, dt * 10);
              p.vy *= 0.9;
            }

            const drawX = doPixel ? Math.round(p.x / 14) * 14 : p.x;
            const drawY = doPixel ? Math.round(p.y / 14) * 14 : p.y;
            if (c === 0) ctx.moveTo(drawX, drawY);
            else ctx.lineTo(drawX, drawY);
          }

          const hue = (lc.hueBase + depthRatio * 55 + auroraShift) % 360;
          const strokeAlpha = 0.34 + depthRatio * 0.48 + glowBoost * 0.2;
          ctx.lineWidth = isWire ? 1.4 : 1.8 + depthRatio * 1.1;
          ctx.strokeStyle = `hsla(${hue | 0}, 82%, 58%, ${Math.min(0.95, strokeAlpha).toFixed(2)})`;
          ctx.stroke();

          if (!isWire) {
            const lastPt = points[start + stride - 1];
            const firstPt = points[start];
            if (lastPt && firstPt) {
              ctx.lineTo(lastPt.x, lastPt.y + 75);
              ctx.lineTo(firstPt.x, firstPt.y + 75);
              ctx.closePath();
              ctx.fillStyle = `hsla(${hue | 0}, 70%, 42%, ${(0.045 + depthRatio * 0.055).toFixed(3)})`;
              ctx.fill();
            }
          }
        }
      }

      // MODES C/D/E/F: LOW-POLY | HONEYCOMB | CRYSTAL SHARDS | VORTEX
      else {
        if (!isPaused) {
          const maxDist = curMode === "shards" ? 190 : 220;
          const maxDistSq = maxDist * maxDist;
          const vortexDistSq = 260 * 260;
          const centerX = width * 0.5;
          const centerY = height * 0.5;
          const amp = curMode === "shards" ? 11 : curMode === "hexagons" ? 5 : 8.5;

          for (let i = 0; i < points.length; i++) {
            const p = points[i];

            if (curMode === "vortex") {
              const r = p.radius ?? 0;
              p.angle = (p.angle ?? 0) + dt * (0.34 / (1 + r * 0.0022));
              const targetX = centerX + Math.cos(p.angle) * r;
              const targetY = centerY + Math.sin(p.angle) * r;

              let mfx = 0;
              let mfy = 0;
              if (mouse.active) {
                const dx = p.x - mouse.x;
                const dy = p.y - mouse.y;
                const distSq = dx * dx + dy * dy;
                if (distSq < vortexDistSq && distSq > 1) {
                  const dist = Math.sqrt(distSq);
                  const spinForce = (1 - dist / 260) * (mouse.down ? 55 : 32);
                  mfx = (-dy / dist) * spinForce - (dx / dist) * 12;
                  mfy = (dx / dist) * spinForce - (dy / dist) * 12;
                }
              }

              p.x += (targetX + mfx - p.x) * 0.09;
              p.y += (targetY + mfy - p.y) * 0.09;
              continue;
            }

            p.phase += p.speed * dt * (curMode === "shards" ? 1.45 : 1.1);
            const targetX = p.baseX + Math.sin(p.phase) * amp;
            const targetY = p.baseY + Math.cos(p.phase * 0.85) * amp;

            let mfx = 0;
            let mfy = 0;
            if (mouse.active) {
              const dx = p.x - mouse.x;
              const dy = p.y - mouse.y;
              const distSq = dx * dx + dy * dy;
              if (distSq < maxDistSq && distSq > 1) {
                const dist = Math.sqrt(distSq);
                const dir = mouse.down ? -1.4 : 1;
                const force = (1 - dist / maxDist) * 38 * dir;
                mfx = (dx / dist) * force;
                mfy = (dy / dist) * force;
              }
            }

            const ax = (targetX + mfx - p.x) * 8.5;
            const ay = (targetY + mfy - p.y) * 8.5 - dampedParallax * 2.2;
            p.vx = (p.vx + ax * dt) * 0.76;
            p.vy = (p.vy + ay * dt) * 0.76;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
          }
        }

        const isShards = curMode === "shards";
        const isHex = curMode === "hexagons";
        const isVortex = curMode === "vortex";

        ctx.lineWidth = isWire ? 1.15 : isShards ? 1.15 : isHex ? 1.0 : 0.7;

        for (let i = 0; i < polygons.length; i++) {
          const poly = polygons[i];
          const idxs = poly.indices;
          const len = idxs.length;
          if (len < 3) continue;

          let cx = 0;
          let cy = 0;
          for (let k = 0; k < len; k++) {
            const pt = points[idxs[k]];
            cx += pt.x;
            cy += pt.y;
          }
          cx /= len;
          cy /= len;

          const dxL = cx - lightX;
          const dyL = cy - lightY;
          const light = Math.max(0, 1 - Math.sqrt(dxL * dxL + dyL * dyL) * invMaxLight);

          const shardScale = (poly.shrink ?? 1) * (doPulse ? pulseScale : 1);
          const facetScale = isShards ? shardScale : doPulse ? pulseScale : 1;

          ctx.beginPath();
          for (let k = 0; k < len; k++) {
            const pt = points[idxs[k]];
            let px = facetScale !== 1 ? cx + (pt.x - cx) * facetScale : pt.x;
            let py = facetScale !== 1 ? cy + (pt.y - cy) * facetScale : pt.y;
            if (doPixel) {
              px = Math.round(px / 14) * 14;
              py = Math.round(py / 14) * 14;
            }
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();

          if (!isWire) {
            const facetAngleGlint = isShards
              ? Math.pow(light, 1.5) * 28
              : Math.max(0, (dxL * 0.0005 - dyL * 0.0005) * 14);
            const hue =
              (lc.hueBase +
                poly.colorSeed * (isShards ? lc.hueSpread * 1.4 : lc.hueSpread) +
                auroraShift +
                360) %
              360;
            const sat = (lc.satBase + light * lc.satLightBoost + (isShards ? 14 : 0)) | 0;
            const lum = Math.min(
              62,
              Math.max(
                5,
                (6 + poly.colorSeed * 7 + light * (25 + glowBoost * 28) + facetAngleGlint) | 0
              )
            );
            const alpha = isShards
              ? (0.35 + light * 0.52).toFixed(2)
              : (0.42 + light * 0.44).toFixed(2);
            ctx.fillStyle = `hsla(${hue | 0},${sat}%,${lum}%,${alpha})`;
            ctx.fill();
          }

          const strokeAlpha = Math.min(
            0.95,
            (isWire ? 0.28 : isShards ? 0.22 : isHex ? 0.16 : 0.1) +
              light * (isShards ? 0.62 : 0.38 + glowBoost * 0.85)
          );
          ctx.strokeStyle = `rgba(${sr},${sg},${sb},${strokeAlpha.toFixed(2)})`;
          ctx.stroke();

          if (isHex && light > 0.2) {
            ctx.beginPath();
            for (let k = 0; k < len; k++) {
              const pt = points[idxs[k]];
              const ix = cx + (pt.x - cx) * 0.45;
              const iy = cy + (pt.y - cy) * 0.45;
              if (k === 0) ctx.moveTo(ix, iy);
              else ctx.lineTo(ix, iy);
            }
            ctx.closePath();
            ctx.strokeStyle = `rgba(${ar},${ag},${ab},${(light * 0.42).toFixed(2)})`;
            ctx.stroke();
          }
        }

        if (isVortex) {
          const coreGrad = ctx.createRadialGradient(
            width * 0.5,
            height * 0.5,
            4,
            width * 0.5,
            height * 0.5,
            150
          );
          coreGrad.addColorStop(0, `rgba(${ar},${ag},${ab},0.32)`);
          coreGrad.addColorStop(0.5, `rgba(${sr},${sg},${sb},0.1)`);
          coreGrad.addColorStop(1, `rgba(${sr},${sg},${sb},0)`);
          ctx.fillStyle = coreGrad;
          ctx.beginPath();
          ctx.arc(width * 0.5, height * 0.5, 150, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // LAYER 2: MIXED & RARE EASTER EGG 3D FALLING POLYHEDRA
      drawMixed3DRain(dt, lc, isPaused, dampedParallax);

      // LAYER 2.2: LIQUID MIRROR-RIVER REFLECTION HORIZON ON SCROLL (Serene, Zero-Flicker!)
      if (smoothScrollRatio > 0.035 && activeGameRef.current !== "defender") {
        const riverReveal = Math.min(1, (smoothScrollRatio - 0.035) / 0.55);
        const riverH = height * (0.1 + riverReveal * 0.2);
        const horizonY = height - riverH;

        // Deep liquid mirror basin
        const basinGrad = ctx.createLinearGradient(0, horizonY, 0, height);
        basinGrad.addColorStop(0, `rgba(6, 10, 18, ${(0.22 * riverReveal).toFixed(3)})`);
        basinGrad.addColorStop(0.35, `rgba(4, 7, 14, ${(0.52 * riverReveal).toFixed(3)})`);
        basinGrad.addColorStop(1, `rgba(3, 5, 11, ${(0.76 * riverReveal).toFixed(3)})`);
        ctx.fillStyle = basinGrad;
        ctx.fillRect(0, horizonY, width, riverH);

        // Glowing horizon waterline
        const lineGrad = ctx.createLinearGradient(0, horizonY, width, horizonY);
        lineGrad.addColorStop(0, "rgba(0,0,0,0)");
        lineGrad.addColorStop(0.2, `rgba(${sr},${sg},${sb},${(0.28 * riverReveal).toFixed(2)})`);
        lineGrad.addColorStop(0.5, `rgba(${ar},${ag},${ab},${(0.58 * riverReveal).toFixed(2)})`);
        lineGrad.addColorStop(0.8, `rgba(${sr},${sg},${sb},${(0.28 * riverReveal).toFixed(2)})`);
        lineGrad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = lineGrad;
        ctx.fillRect(0, horizonY, width, 1.5);

        // Mirror reflection shimmer of the light source & shapes dancing on liquid ripples
        const rippleRows = tierRef.current === "eco" ? 10 : 16;
        const reflectCenterX = width * 0.5 + (lightX - width * 0.5) * 0.55;
        for (let row = 0; row < rippleRows; row++) {
          const tRow = (row + 0.5) / rippleRows;
          const ry = horizonY + 6 + tRow * tRow * (riverH - 10);
          const waveShift = Math.sin(timeSec * 1.9 + row * 0.95 + smoothScrollRatio * 5) * (14 + tRow * 24);
          const spanW = (110 + tRow * 220) * (0.75 + 0.25 * Math.cos(timeSec * 1.3 + row));
          const alpha = (1 - tRow * 0.72) * 0.22 * riverReveal;
          ctx.fillStyle =
            row % 2 === 0
              ? `rgba(${sr},${sg},${sb},${alpha.toFixed(3)})`
              : `rgba(${ar},${ag},${ab},${(alpha * 0.85).toFixed(3)})`;
          ctx.fillRect(reflectCenterX - spanW * 0.5 + waveShift, ry, spanW, 1.4 + tRow * 1.6);
        }

        // Mirrored vertical light reflections of nearby 3D shapes above the waterline
        const shapes = rainRef.current;
        for (let i = 0; i < shapes.length; i++) {
          const s = shapes[i];
          if (s.y < horizonY && s.y > horizonY - height * 0.42) {
            const distAbove = (horizonY - s.y) / (height * 0.42);
            const ry = horizonY + distAbove * riverH * 0.78;
            const shimmerW = s.baseScale * s.z * (0.7 + distAbove * 0.8);
            const waveX = Math.sin(timeSec * 2.3 + i * 1.7) * 8;
            const rAlpha = (1 - distAbove) * 0.22 * riverReveal;
            ctx.fillStyle =
              s.pattern === "rare"
                ? `hsla(${s.rareHue | 0}, 92%, 65%, ${(rAlpha * 1.6).toFixed(3)})`
                : `rgba(${ar},${ag},${ab},${rAlpha.toFixed(3)})`;
            ctx.fillRect(s.x - shimmerW * 0.5 + waveX, ry, shimmerW, 2.2);
          }
        }
      }

      // LAYER 2.3: #6 — BLACK HOLE ACCRETION DISK ON LONG PRESS
      if (blackHoleCharge > 0.02 && activeGameRef.current === "none") {
        const bx = mouse.x;
        const by = mouse.y;
        const diskR = 24 + blackHoleCharge * 46;

        // Swirl nearby shapes & points gently into the orbital vortex!
        const shapes = rainRef.current;
        for (let i = 0; i < shapes.length; i++) {
          const s = shapes[i];
          const dx = bx - s.x;
          const dy = by - s.y;
          const dSq = dx * dx + dy * dy;
          if (dSq < 420 * 420 && dSq > 160) {
            const d = Math.sqrt(dSq);
            const pull = (1 - d / 420) * (240 + blackHoleCharge * 320) * dt;
            s.vx += ((dx / d) * pull - (dy / d) * pull * 0.7);
            s.vy += ((dy / d) * pull + (dx / d) * pull * 0.7);
          }
        }

        const halo = ctx.createRadialGradient(bx, by, diskR * 0.35, bx, by, diskR * 2.6);
        halo.addColorStop(0, `rgba(${ar},${ag},${ab},${(0.55 * blackHoleCharge).toFixed(2)})`);
        halo.addColorStop(0.5, `rgba(${sr},${sg},${sb},${(0.24 * blackHoleCharge).toFixed(2)})`);
        halo.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(bx, by, diskR * 2.6, 0, Math.PI * 2);
        ctx.fill();

        // Swirling accretion rings
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(timeSec * (3.5 + blackHoleCharge * 5));
        ctx.setLineDash([12, 8]);
        ctx.strokeStyle = `rgba(${ar},${ag},${ab},${(0.45 + blackHoleCharge * 0.5).toFixed(2)})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, diskR * 1.15, 0, Math.PI * 2);
        ctx.stroke();
        ctx.rotate(-timeSec * 6.5);
        ctx.strokeStyle = `rgba(255,255,255,${(0.35 + blackHoleCharge * 0.55).toFixed(2)})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, diskR * 0.78, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // Pitch-black singularity event horizon
        ctx.fillStyle = "#040407";
        ctx.beginPath();
        ctx.arc(bx, by, diskR * 0.54, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `rgba(255,255,255,${(0.6 * blackHoleCharge).toFixed(2)})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // LAYER 2.5: SHOOTING COMETS + TRUE ATMOSPHERIC MIDNIGHT METEOR SHOWER (#20)
      if (!isPaused && activeGameRef.current === "none") {
        const idleMs = time - lastActivityTime;
        if (idleMs > 18000 && !isIdleShower) {
          isIdleShower = true;
          nextCometTime = time;
          window.dispatchEvent(new CustomEvent("canvas-idle-change", { detail: { idle: true } }));
        }
      }
      const targetIdleFade = isIdleShower && activeGameRef.current === "none" ? 1 : 0;
      idleFade = lerp(idleFade, targetIdleFade, Math.min(1, dt * (targetIdleFade > 0 ? 1.4 : 4.5)));

      // Deepen the entire night sky when the Meteor Shower ambiance begins!
      if (idleFade > 0.01) {
        const skyGrad = ctx.createRadialGradient(
          width * 0.5,
          height * 0.35,
          width * 0.08,
          width * 0.5,
          height * 0.5,
          Math.max(width, height) * 0.82
        );
        skyGrad.addColorStop(0, `rgba(6, 10, 26, ${(0.52 * idleFade).toFixed(3)})`);
        skyGrad.addColorStop(0.6, `rgba(4, 6, 16, ${(0.72 * idleFade).toFixed(3)})`);
        skyGrad.addColorStop(1, `rgba(2, 3, 9, ${(0.86 * idleFade).toFixed(3)})`);
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, width, height);

        // Twinkling deep-night observatory stardust
        for (let s = 0; s < 36; s++) {
          const sx = ((s * 197.3 + 41) % 1000) * 0.001 * width;
          const sy = ((s * 313.7 + 83) % 1000) * 0.001 * height * 0.82;
          const tw = (0.28 + 0.72 * Math.abs(Math.sin(timeSec * (1.2 + (s % 4) * 0.4) + s))) * idleFade;
          ctx.fillStyle = `rgba(226, 238, 255, ${(tw * 0.75).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, s % 5 === 0 ? 1.6 : 1.0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!isPaused && activeGameRef.current === "none") {
        const maxComets = isIdleShower ? 7 : 1;
        if (cometsRef.current.length < maxComets && time >= nextCometTime) {
          const fromLeft = isIdleShower ? Math.random() < 0.85 : Math.random() < 0.5;
          const startX = isIdleShower
            ? fromLeft
              ? Math.random() * width * 0.65 - 60
              : width * (0.35 + Math.random() * 0.65) + 60
            : fromLeft
            ? -40
            : width + 40;
          const startY = isIdleShower ? -20 + Math.random() * height * 0.36 : height * (0.08 + Math.random() * 0.35);
          cometsRef.current.push({
            x: startX,
            y: startY,
            vx: (fromLeft ? 1 : -1) * (540 + Math.random() * 340),
            vy: (isIdleShower ? 210 : 130) + Math.random() * 170,
            life: 0,
            maxLife: isIdleShower ? 1.05 + Math.random() * 0.45 : 1.4,
            hue: (lc.hueBase + (isIdleShower ? (Math.random() - 0.5) * 110 : 40) + 360) % 360,
          });
          nextCometTime = isIdleShower
            ? time + 380 + Math.random() * 560
            : time + 16000 + Math.random() * 14000;
        }
      }

      if (cometsRef.current.length > 0) {
        const nextComets: ShootingComet[] = [];
        for (let i = 0; i < cometsRef.current.length; i++) {
          const c = cometsRef.current[i];
          if (!isPaused) {
            c.life += dt;
            c.x += c.vx * dt;
            c.y += c.vy * dt;
          }
          const progress = c.life / c.maxLife;
          if (progress < 1 && c.x > -240 && c.x < width + 240 && c.y < height + 160) {
            const alpha = Math.sin(progress * Math.PI) * (isIdleShower ? 0.98 : 0.88);
            const tailScale = isIdleShower ? 0.25 : 0.16;
            const tailX = c.x - c.vx * tailScale;
            const tailY = c.y - c.vy * tailScale;

            // Outer ionized glow trail
            const glowGrad = ctx.createLinearGradient(c.x, c.y, tailX, tailY);
            glowGrad.addColorStop(0, `hsla(${c.hue | 0}, 95%, 78%, ${(alpha * 0.72).toFixed(2)})`);
            glowGrad.addColorStop(0.45, `hsla(${c.hue | 0}, 90%, 58%, ${(alpha * 0.34).toFixed(2)})`);
            glowGrad.addColorStop(1, `hsla(${c.hue | 0}, 90%, 55%, 0)`);
            ctx.strokeStyle = glowGrad;
            ctx.lineWidth = isIdleShower ? 5.5 : 3.2;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(c.x, c.y);
            ctx.lineTo(tailX, tailY);
            ctx.stroke();

            // White-hot crisp inner meteor streak
            const coreGrad = ctx.createLinearGradient(c.x, c.y, tailX, tailY);
            coreGrad.addColorStop(0, `rgba(255,255,255,${alpha.toFixed(2)})`);
            coreGrad.addColorStop(0.5, `hsla(${c.hue | 0}, 95%, 82%, ${(alpha * 0.6).toFixed(2)})`);
            coreGrad.addColorStop(1, "rgba(255,255,255,0)");
            ctx.strokeStyle = coreGrad;
            ctx.lineWidth = isIdleShower ? 2.2 : 1.5;
            ctx.beginPath();
            ctx.moveTo(c.x, c.y);
            ctx.lineTo(tailX, tailY);
            ctx.stroke();
            ctx.lineCap = "butt";

            // Luminous meteor head + sparkle flare
            ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(c.x, c.y, isIdleShower ? 3.4 : 2.5, 0, Math.PI * 2);
            ctx.fill();
            nextComets.push(c);
          }
        }
        cometsRef.current = nextComets;
      }

      // LAYER 2.8: FULL-SCREEN INTEGRATED ARCADE GAMES (#1 POLYGON DEFENDER & #15 STAR ARCHITECT)
      const curGame = activeGameRef.current;
      if (curGame === "defender") {
        const st = arcadeStateRef.current;
        if (!st.finished && !isPaused) {
          const prevSec = Math.ceil(st.timeLeft);
          st.timeLeft = Math.max(0, st.timeLeft - dt);
          st.wave = st.timeLeft > 20 ? 1 : st.timeLeft > 10 ? 2 : 3;
          if (Math.ceil(st.timeLeft) !== prevSec) {
            if (st.timeLeft <= 0) {
              st.finished = true;
              spawnBurst(width * 0.5, height * 0.4, true);
            }
            emitArcadeUpdate();
          }

          const spawnEvery = st.wave === 1 ? 0.78 : st.wave === 2 ? 0.58 : 0.44;
          st.spawnAccum += dt;
          if (st.spawnAccum >= spawnEvery && defenderTargetsRef.current.length < 12) {
            st.spawnAccum = 0;
            const gold = Math.random() < (st.wave === 3 ? 0.32 : 0.22);
            defenderTargetsRef.current.push({
              x: 60 + Math.random() * Math.max(80, width - 120),
              y: -36,
              vx: (Math.random() - 0.5) * (gold ? 155 : 85),
              vy: (gold ? 135 : 75) + st.wave * 18 + Math.random() * 55,
              r: gold ? 22 : 28 + Math.random() * 10,
              rot: Math.random() * Math.PI * 2,
              vrot: (Math.random() - 0.5) * 3.4,
              sides: gold ? 4 : 5 + Math.floor(Math.random() * 3),
              gold,
            });
          }
        }

        // Subtle lock-on brackets around shootable falling 3D shapes so players immediately know they can blast them!
        const shapes = rainRef.current;
        for (let i = 0; i < shapes.length; i++) {
          const s = shapes[i];
          if (s.y < 10 || s.y > height - 20) continue;
          const r = s.baseScale * s.z * 1.1;
          ctx.strokeStyle =
            s.pattern === "rare"
              ? `hsla(${s.rareHue | 0}, 95%, 68%, 0.72)`
              : `rgba(${ar},${ag},${ab},0.28)`;
          ctx.lineWidth = s.pattern === "rare" ? 1.8 : 1;
          ctx.beginPath();
          ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Render & update dedicated arcade targets
        const nextTargets: DefenderTarget[] = [];
        for (let i = 0; i < defenderTargetsRef.current.length; i++) {
          const t = defenderTargetsRef.current[i];
          if (!isPaused && !st.finished) {
            t.x += t.vx * dt;
            t.y += t.vy * dt;
            t.rot += t.vrot * dt;
            if (t.x < t.r + 20 || t.x > width - t.r - 20) t.vx *= -1;
          }
          if (t.y < height + 50) {
            ctx.save();
            ctx.translate(t.x, t.y);
            ctx.rotate(t.rot);
            ctx.beginPath();
            for (let k = 0; k < t.sides; k++) {
              const ang = (k / t.sides) * Math.PI * 2;
              const px = Math.cos(ang) * t.r;
              const py = Math.sin(ang) * t.r;
              if (k === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.fillStyle = t.gold ? "rgba(251,191,36,0.26)" : `rgba(${sr},${sg},${sb},0.24)`;
            ctx.fill();
            ctx.strokeStyle = t.gold ? "rgba(253,224,71,0.96)" : `rgba(${ar},${ag},${ab},0.96)`;
            ctx.lineWidth = 2.2;
            ctx.stroke();

            ctx.fillStyle = t.gold ? "#fef08a" : "#ffffff";
            ctx.beginPath();
            ctx.arc(0, 0, 3.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            nextTargets.push(t);
          }
        }
        defenderTargetsRef.current = nextTargets;

        // Rotating Cyber Laser Turret at bottom center tracking mouse aim!
        const turretX = width * 0.5;
        const turretY = height - 24;
        const aimAngle = mouse.active
          ? Math.atan2(mouse.y - turretY, mouse.x - turretX)
          : -Math.PI / 2;
        ctx.save();
        ctx.translate(turretX, turretY);
        ctx.rotate(aimAngle);
        ctx.strokeStyle = `rgba(${ar},${ag},${ab},0.95)`;
        ctx.fillStyle = "rgba(10, 14, 24, 0.9)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(8, -4);
        ctx.lineTo(28, -4);
        ctx.moveTo(8, 4);
        ctx.lineTo(28, 4);
        ctx.stroke();
        ctx.restore();

        // Render twin-core laser beams
        const nextLasers: LaserBeam[] = [];
        for (let i = 0; i < lasersRef.current.length; i++) {
          const l = lasersRef.current[i];
          l.life += dt;
          if (l.life < l.maxLife) {
            const alpha = 1 - l.life / l.maxLife;
            ctx.strokeStyle = `rgba(${ar},${ag},${ab},${(alpha * 0.7).toFixed(2)})`;
            ctx.lineWidth = l.hit ? 7 : 4.5;
            ctx.beginPath();
            ctx.moveTo(l.x1, l.y1);
            ctx.lineTo(l.x2, l.y2);
            ctx.stroke();

            ctx.strokeStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
            ctx.lineWidth = l.hit ? 2.4 : 1.5;
            ctx.beginPath();
            ctx.moveTo(l.x1, l.y1);
            ctx.lineTo(l.x2, l.y2);
            ctx.stroke();
            nextLasers.push(l);
          }
        }
        lasersRef.current = nextLasers;

        // Floating +score popups
        const nextFloats: FloatScore[] = [];
        ctx.font = "700 15px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.textAlign = "center";
        for (let i = 0; i < floatScoresRef.current.length; i++) {
          const f = floatScoresRef.current[i];
          f.life += dt;
          f.y -= 50 * dt;
          if (f.life < f.maxLife) {
            const alpha = 1 - f.life / f.maxLife;
            ctx.fillStyle = f.gold
              ? `rgba(253,224,71,${alpha.toFixed(2)})`
              : `rgba(255,255,255,${alpha.toFixed(2)})`;
            ctx.fillText(f.text, f.x, f.y);
            nextFloats.push(f);
          }
        }
        ctx.textAlign = "start";
        floatScoresRef.current = nextFloats;

        // Crisp aiming crosshair at mouse cursor
        if (mouse.active && !st.finished) {
          ctx.strokeStyle = `rgba(${ar},${ag},${ab},0.92)`;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(mouse.x, mouse.y, 16, 0, Math.PI * 2);
          ctx.moveTo(mouse.x - 24, mouse.y);
          ctx.lineTo(mouse.x - 10, mouse.y);
          ctx.moveTo(mouse.x + 10, mouse.y);
          ctx.lineTo(mouse.x + 24, mouse.y);
          ctx.moveTo(mouse.x, mouse.y - 24);
          ctx.lineTo(mouse.x, mouse.y - 10);
          ctx.moveTo(mouse.x, mouse.y + 10);
          ctx.lineTo(mouse.x, mouse.y + 24);
          ctx.stroke();
        }
      } else if (curGame === "stars") {
        const st = arcadeStateRef.current;
        const positions = NB_STAR_NODES.map((_, idx) => getStarScreenPos(idx));

        // 1. Render user-woven Custom Background Star Constellations with traveling starlight pulses!
        const links = customStarLinksRef.current;
        for (let i = 0; i < links.length; i++) {
          const link = links[i];
          const pa = points[link.a];
          const pb = points[link.b];
          if (!pa || !pb) continue;
          const posA = getBgStarPos(pa, scrollY);
          const posB = getBgStarPos(pb, scrollY);
          if (!isPaused) link.pulse = (link.pulse + dt * 0.45) % 1;

          ctx.strokeStyle = `rgba(${sr},${sg},${sb},0.75)`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(posA.x, posA.y);
          ctx.lineTo(posB.x, posB.y);
          ctx.stroke();

          // Traveling starlight pulse along woven line
          const px = posA.x + (posB.x - posA.x) * link.pulse;
          const py = posA.y + (posB.y - posA.y) * link.pulse;
          ctx.fillStyle = "rgba(255,255,255,0.92)";
          ctx.beginPath();
          ctx.arc(px, py, 2.6, 0, Math.PI * 2);
          ctx.fill();

          // Highlight anchored star endpoints
          ctx.fillStyle = `rgba(${ar},${ag},${ab},0.95)`;
          ctx.beginPath();
          ctx.arc(posA.x, posA.y, 4.2, 0, Math.PI * 2);
          ctx.arc(posB.x, posB.y, 4.2, 0, Math.PI * 2);
          ctx.fill();
        }

        // Live preview laser thread from currently anchored background star to mouse cursor!
        const anchoredIdx = selectedBgStarRef.current;
        if (anchoredIdx !== null && points[anchoredIdx] && mouse.active) {
          const aPos = getBgStarPos(points[anchoredIdx], scrollY);
          ctx.setLineDash([5, 5]);
          ctx.strokeStyle = `rgba(${ar},${ag},${ab},0.78)`;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(aPos.x, aPos.y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(aPos.x, aPos.y, 10 + Math.sin(timeSec * 5) * 2.5, 0, Math.PI * 2);
          ctx.stroke();
        }

        // 2. Faint dashed blueprint guide for the NB constellation
        ctx.setLineDash([4, 6]);
        ctx.strokeStyle = `rgba(${sr},${sg},${sb},0.22)`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (let i = 1; i < positions.length; i++) {
          if (NB_STAR_NODES[i].letter !== NB_STAR_NODES[i - 1].letter) continue;
          ctx.moveTo(positions[i - 1].x, positions[i - 1].y);
          ctx.lineTo(positions[i].x, positions[i].y);
        }
        ctx.moveTo(positions[10].x, positions[10].y);
        ctx.lineTo(positions[4].x, positions[4].y);
        ctx.stroke();
        ctx.setLineDash([]);

        // Bright completed NB constellation lines
        if (st.starStep > 1) {
          ctx.strokeStyle = `rgba(${ar},${ag},${ab},0.95)`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          for (let i = 1; i < st.starStep; i++) {
            if (NB_STAR_NODES[i].letter !== NB_STAR_NODES[i - 1].letter) continue;
            ctx.moveTo(positions[i - 1].x, positions[i - 1].y);
            ctx.lineTo(positions[i].x, positions[i].y);
          }
          if (st.starStep >= NB_STAR_NODES.length) {
            ctx.moveTo(positions[10].x, positions[10].y);
            ctx.lineTo(positions[4].x, positions[4].y);
          }
          ctx.stroke();
        }

        // Draw all 11 NB stars + pulsing lock-on ring on next star
        for (let i = 0; i < positions.length; i++) {
          const pos = positions[i];
          const done = i < st.starStep;
          const isTarget = i === st.starStep && !st.finished;

          if (isTarget) {
            const pulseR = 16 + Math.sin(timeSec * 6) * 5;
            ctx.strokeStyle = `rgba(${ar},${ag},${ab},0.95)`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(pos.x, pos.y, pulseR, 0, Math.PI * 2);
            ctx.stroke();
          }

          ctx.fillStyle = done
            ? "#ffffff"
            : isTarget
            ? `rgba(${ar},${ag},${ab},1)`
            : `rgba(${sr},${sg},${sb},0.55)`;
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, done ? 6 : isTarget ? 7.5 : 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // LAYER 3: INTERACTIVE CLICK SHOCKWAVES, COLOR BURSTS & OPTIONAL CURSOR SPARKLE TRAIL
      if (trailRef.current.length > 0) {
        const nextTrail: TrailSpark[] = [];
        for (let i = 0; i < trailRef.current.length; i++) {
          const sp = trailRef.current[i];
          if (!isPaused) {
            sp.life += dt;
            sp.x += sp.vx * dt;
            sp.y += sp.vy * dt;
          }
          if (sp.life < sp.maxLife) {
            const alpha = Math.max(0, 1 - sp.life / sp.maxLife);
            ctx.fillStyle = `hsla(${sp.hue | 0}, 90%, 68%, ${(alpha * 0.85).toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, sp.size * alpha, 0, Math.PI * 2);
            ctx.fill();
            nextTrail.push(sp);
          }
        }
        trailRef.current = nextTrail;
      }

      if (ringsRef.current.length > 0) {
        const nextRings: ShockRing[] = [];
        for (let i = 0; i < ringsRef.current.length; i++) {
          const ring = ringsRef.current[i];
          if (!isPaused) {
            ring.radius += 540 * dt;
            ring.alpha = Math.max(0, 1 - ring.radius / ring.maxRadius) * 0.68;
          }
          if (ring.radius < ring.maxRadius && ring.alpha > 0.01) {
            const hue = (lc.hueBase + ring.hueShift) % 360;
            ctx.strokeStyle = `hsla(${hue | 0}, 86%, 62%, ${ring.alpha.toFixed(2)})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
            ctx.stroke();
            nextRings.push(ring);
          }
        }
        ringsRef.current = nextRings;
      }

      if (burstsRef.current.length > 0) {
        const nextBursts: BurstParticle[] = [];
        for (let i = 0; i < burstsRef.current.length; i++) {
          const b = burstsRef.current[i];
          if (!isPaused) {
            b.life += dt;
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            b.vy += 170 * dt;
            b.vx *= 0.97;
            b.angle += b.vAngle * dt;
          }
          if (b.life < b.maxLife) {
            const alpha = Math.max(0, 1 - b.life / b.maxLife);
            ctx.save();
            ctx.translate(b.x, b.y);
            ctx.rotate(b.angle);
            ctx.fillStyle = `hsla(${b.hue | 0}, 88%, 62%, ${(alpha * 0.9).toFixed(2)})`;
            ctx.beginPath();
            ctx.moveTo(0, -b.size);
            ctx.lineTo(b.size * 0.86, b.size * 0.65);
            ctx.lineTo(-b.size * 0.86, b.size * 0.65);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
            nextBursts.push(b);
          }
        }
        burstsRef.current = nextBursts;
      }
    };

    rafRef.current = requestAnimationFrame(render);

    return () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("scroll", handleScrollActivity);
      window.removeEventListener("keydown", handleKeyActivity);
      window.removeEventListener("canvas-avatar-burst", handleAvatarBurst);
      document.removeEventListener("visibilitychange", handleVisibility);
      if (interactive) {
        window.removeEventListener("pointermove", handlePointerMove);
        window.removeEventListener("pointerdown", handlePointerDown);
        window.removeEventListener("pointerup", handlePointerUp);
        window.removeEventListener("pointerleave", handlePointerLeave);
        window.removeEventListener("click", handleClick);
        window.removeEventListener("dblclick", handleDblClick);
        window.removeEventListener("deviceorientation", handleOrientation);
      }
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [initGeometry, initRain, createRainShape, interactive]);

  const isInteractiveGame = activeGame === "defender" || activeGame === "stars";

  return (
    <div
      className={`fixed inset-0 overflow-hidden transition-colors duration-500 ${
        isInteractiveGame
          ? "pointer-events-auto z-[55] bg-[#04060d]/82 cursor-crosshair"
          : "pointer-events-none z-[1]"
      }`}
    >
      <canvas ref={canvasRef} className="w-full h-full block" style={{ opacity: 0.96 }} />
      {!isInteractiveGame && (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none bg-gradient-to-b from-black/40 via-transparent to-black/72"
        />
      )}
    </div>
  );
}
