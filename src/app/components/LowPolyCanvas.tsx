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
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const modeRef = useRef<CanvasAIMode>(mode);
  const paletteRef = useRef<CanvasPalette>(palette);
  const dynamicColorsRef = useRef<boolean>(dynamicColors);
  const effectsRef = useRef<CanvasEffects>(effects);
  const wireframeRef = useRef<boolean>(wireframeOnly);
  const pausedRef = useRef<boolean>(paused);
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
  const cometRef = useRef<ShootingComet | null>(null);
  const trailRef = useRef<TrailSpark[]>([]);
  const matrixRef = useRef<MatrixColumn[]>([]);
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

    const handlePointerMove = (e: PointerEvent) => {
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
      if (isInteractiveControl(e.target)) return;
      mouseRef.current.down = true;
      mouseRef.current.x = e.clientX;
      mouseRef.current.y = e.clientY;
      mouseRef.current.active = true;
    };

    const handlePointerUp = () => {
      mouseRef.current.down = false;
    };

    const handlePointerLeave = () => {
      mouseRef.current.active = false;
      mouseRef.current.down = false;
    };

    const handleClick = (e: MouseEvent) => {
      if (isInteractiveControl(e.target)) return;
      spawnBurst(e.clientX, e.clientY, false);
    };

    const handleDblClick = (e: MouseEvent) => {
      if (isInteractiveControl(e.target)) return;
      spawnBurst(e.clientX, e.clientY, true);
    };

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
    let prevScrollY = window.scrollY || 0;
    let smoothScrollVel = 0;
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

      // #4 — Clearly visible Scroll-Reactive Depth, Kinetic Velocity & Chromatic Drift!
      const scrollY = window.scrollY || 0;
      const rawScrollDelta = Math.max(-55, Math.min(55, scrollY - prevScrollY));
      prevScrollY = scrollY;
      smoothScrollVel = lerp(smoothScrollVel, rawScrollDelta, 0.28);
      const scrollEnergy = Math.min(1, Math.abs(smoothScrollVel) / 22);
      const docSpan = Math.max(1, document.documentElement.scrollHeight - height);
      const scrollRatio = Math.min(1, Math.max(0, scrollY / docSpan));
      const scrollHueTilt = !isDynamicFlow && curPalette !== "mono" ? scrollRatio * 72 : 0;

      let lightX: number;
      let lightY: number;
      if (mouse.active) {
        lightX = mouse.x;
        lightY = mouse.y;
      } else if (gyroRef.current.active) {
        lightX = gyroRef.current.nx * width;
        lightY = gyroRef.current.ny * height;
      } else {
        lightX = width * (0.5 + Math.cos(timeSec * 0.28 + scrollRatio * 2.6) * 0.3);
        lightY = height * (0.18 + scrollRatio * 0.64 + Math.sin(timeSec * 0.34) * 0.1);
      }

      // Apply scroll chromatic drift to ALL 8 worlds (including Matrix, Stars, Neural & Wireframe)
      let sr = lc.strokeRgb[0] | 0;
      let sg = lc.strokeRgb[1] | 0;
      let sb = lc.strokeRgb[2] | 0;
      let ar = lc.altRgb[0] | 0;
      let ag = lc.altRgb[1] | 0;
      let ab = lc.altRgb[2] | 0;
      if (scrollHueTilt > 1) {
        const shiftedPrimary = hslToRgb((lc.hueBase + scrollHueTilt) % 360, 78, 54);
        const shiftedAlt = hslToRgb((lc.hueBase + scrollHueTilt + 46) % 360, 82, 58);
        const mix = Math.min(0.75, scrollRatio * 0.85);
        sr = Math.round(lerp(sr, shiftedPrimary[0], mix));
        sg = Math.round(lerp(sg, shiftedPrimary[1], mix));
        sb = Math.round(lerp(sb, shiftedPrimary[2], mix));
        ar = Math.round(lerp(ar, shiftedAlt[0], mix));
        ag = Math.round(lerp(ag, shiftedAlt[1], mix));
        ab = Math.round(lerp(ab, shiftedAlt[2], mix));
      }

      // Scroll-reactive Ambient Atmospheric Horizon Band (always subtly visible, surges on scroll!)
      const horizonY = height * (0.14 + scrollRatio * 0.72);
      const horizonX = width * (0.5 + Math.sin(scrollRatio * Math.PI * 1.5) * 0.26);
      const horizonRadius = Math.max(width, height) * (0.46 + scrollEnergy * 0.14);
      const horizonAlpha = 0.08 + scrollRatio * 0.06 + scrollEnergy * 0.14;
      const horizonGrad = ctx.createRadialGradient(
        horizonX,
        horizonY,
        10,
        horizonX,
        horizonY,
        horizonRadius
      );
      horizonGrad.addColorStop(0, `rgba(${sr},${sg},${sb},${horizonAlpha.toFixed(3)})`);
      horizonGrad.addColorStop(0.55, `rgba(${ar},${ag},${ab},${(horizonAlpha * 0.38).toFixed(3)})`);
      horizonGrad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = horizonGrad;
      ctx.fillRect(0, 0, width, height);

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
            const speedBoost = (mouse.down ? 1.85 : 1) + scrollEnergy * 1.4;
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
            const ay = (targetY + mfy - p.y) * 8.5 - smoothScrollVel * 6.5;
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
      drawMixed3DRain(dt, lc, isPaused, smoothScrollVel);

      // LAYER 2.5: RARE AMBIENT SHOOTING COMET EASTER EGG
      if (!isPaused && !cometRef.current && time >= nextCometTime) {
        const fromLeft = Math.random() < 0.5;
        cometRef.current = {
          x: fromLeft ? -40 : width + 40,
          y: height * (0.08 + Math.random() * 0.35),
          vx: (fromLeft ? 1 : -1) * (540 + Math.random() * 260),
          vy: 120 + Math.random() * 110,
          life: 0,
          maxLife: 1.45,
          hue: (lc.hueBase + 40) % 360,
        };
        nextCometTime = time + 16000 + Math.random() * 14000;
      }

      if (cometRef.current) {
        const c = cometRef.current;
        if (!isPaused) {
          c.life += dt;
          c.x += c.vx * dt;
          c.y += c.vy * dt;
        }
        const progress = c.life / c.maxLife;
        if (progress >= 1 || c.x < -160 || c.x > width + 160 || c.y > height + 100) {
          cometRef.current = null;
        } else {
          const alpha = Math.sin(progress * Math.PI) * 0.85;
          const tailX = c.x - c.vx * 0.16;
          const tailY = c.y - c.vy * 0.16;
          const grad = ctx.createLinearGradient(c.x, c.y, tailX, tailY);
          grad.addColorStop(0, `hsla(${c.hue | 0}, 95%, 82%, ${alpha.toFixed(2)})`);
          grad.addColorStop(0.4, `hsla(${c.hue | 0}, 90%, 60%, ${(alpha * 0.45).toFixed(2)})`);
          grad.addColorStop(1, `hsla(${c.hue | 0}, 90%, 60%, 0)`);
          ctx.strokeStyle = grad;
          ctx.lineWidth = 2.2;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(c.x, c.y);
          ctx.lineTo(tailX, tailY);
          ctx.stroke();
          ctx.lineCap = "butt";

          ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(c.x, c.y, 2.5, 0, Math.PI * 2);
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

  return (
    <div className="fixed inset-0 pointer-events-none z-[1] overflow-hidden">
      <canvas ref={canvasRef} className="w-full h-full block" style={{ opacity: 0.96 }} />
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none bg-gradient-to-b from-black/40 via-transparent to-black/72"
      />
    </div>
  );
}
