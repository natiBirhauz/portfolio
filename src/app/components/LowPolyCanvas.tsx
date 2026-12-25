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
  | "shards"    // Shattered floating crystal prism islands with dark voids
  | "neural"    // Pure AI Neural Network with traveling laser pulses (no triangle grid)
  | "quantum"   // Flowing 3D-projected glowing Energy Wave ribbons (no triangle grid)
  | "vortex";   // Rotating Polar Spiral Galaxy with glowing core

export type CanvasDensity = "low" | "medium" | "high";
export type RainShapeKind = "mix" | "tetra" | "octa" | "cube";
export type RainAmount = "low" | "medium" | "high";
export type RainSize = "sm" | "md" | "lg";
export type RainStyle = "wireframe" | "filled";
export type ClickFxMode = "shockwave" | "burst" | "off";

export interface RainConfig {
  enabled: boolean;
  amount: RainAmount;
  size: RainSize;
  shape: RainShapeKind;
  style: RainStyle;
}

export interface CanvasEffects {
  glow: boolean;
  motionSmear: boolean;
  pulse: boolean;
  pixelate: boolean;
}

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
  shrink?: number; // Used in Shards mode for floating shattered islands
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
  kind: 0 | 1 | 2;
  tintAlt: boolean;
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

// 3D Polyhedron definitions (vertices, edges, AND faces for filled low-poly 3D rendering!)
const POLY_VERTS: Array<Array<[number, number, number]>> = [
  // 0: Tetrahedron (Pyramid)
  [
    [0, 1.05, 0],
    [-0.95, -0.35, 0.55],
    [0.95, -0.35, 0.55],
    [0, -0.35, -1.1],
  ],
  // 1: Octahedron (Diamond)
  [
    [0, 1.1, 0],
    [0, -1.1, 0],
    [1.0, 0, 0],
    [-1.0, 0, 0],
    [0, 0, 1.0],
    [0, 0, -1.0],
  ],
  // 2: Cube
  [
    [-0.72, -0.72, -0.72],
    [0.72, -0.72, -0.72],
    [0.72, 0.72, -0.72],
    [-0.72, 0.72, -0.72],
    [-0.72, -0.72, 0.72],
    [0.72, -0.72, 0.72],
    [0.72, 0.72, 0.72],
    [-0.72, 0.72, 0.72],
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
];

const POLY_FACES: Array<Array<number[]>> = [
  // Tetrahedron faces
  [
    [0, 1, 2],
    [0, 2, 3],
    [0, 3, 1],
    [1, 3, 2],
  ],
  // Octahedron faces
  [
    [0, 4, 2], [0, 2, 5], [0, 5, 3], [0, 3, 4],
    [1, 2, 4], [1, 5, 2], [1, 3, 5], [1, 4, 3],
  ],
  // Cube faces
  [
    [0, 1, 2, 3],
    [4, 5, 6, 7],
    [0, 1, 5, 4],
    [2, 3, 7, 6],
    [0, 3, 7, 4],
    [1, 2, 6, 5],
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

export const DEFAULT_RAIN_CONFIG: RainConfig = {
  enabled: true,
  amount: "medium",
  size: "md",
  shape: "mix",
  style: "filled",
};

interface Props {
  mode?: CanvasAIMode;
  palette?: CanvasPalette;
  dynamicColors?: boolean;
  density?: CanvasDensity;
  effects?: CanvasEffects;
  wireframeOnly?: boolean;
  rainConfig?: RainConfig;
  clickFx?: ClickFxMode;
  paused?: boolean;
  resetSignal?: number;
  onAutoEcoTrigger?: () => void;
  interactive?: boolean;
}

export default function LowPolyCanvas({
  mode = "core",
  palette = "emerald",
  dynamicColors = false,
  density = "medium",
  effects = {
    glow: false,
    motionSmear: false,
    pulse: false,
    pixelate: false,
  },
  wireframeOnly = false,
  rainConfig = DEFAULT_RAIN_CONFIG,
  clickFx = "burst",
  paused = false,
  resetSignal = 0,
  onAutoEcoTrigger,
  interactive = true,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const modeRef = useRef<CanvasAIMode>(mode);
  const paletteRef = useRef<CanvasPalette>(palette);
  const dynamicColorsRef = useRef<boolean>(dynamicColors);
  const densityRef = useRef<CanvasDensity>(density);
  const effectsRef = useRef<CanvasEffects>(effects);
  const wireframeRef = useRef<boolean>(wireframeOnly);
  const rainConfigRef = useRef<RainConfig>(rainConfig);
  const clickFxRef = useRef<ClickFxMode>(clickFx);
  const pausedRef = useRef<boolean>(paused);
  const autoEcoCallbackRef = useRef(onAutoEcoTrigger);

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
  const rafRef = useRef<number | null>(null);

  useEffect(() => { modeRef.current = mode; }, [mode]);
  useEffect(() => { paletteRef.current = palette; }, [palette]);
  useEffect(() => { dynamicColorsRef.current = dynamicColors; }, [dynamicColors]);
  useEffect(() => { densityRef.current = density; }, [density]);
  useEffect(() => { effectsRef.current = effects; }, [effects]);
  useEffect(() => { wireframeRef.current = wireframeOnly; }, [wireframeOnly]);
  useEffect(() => { rainConfigRef.current = rainConfig; }, [rainConfig]);
  useEffect(() => { clickFxRef.current = clickFx; }, [clickFx]);
  useEffect(() => { pausedRef.current = paused; }, [paused]);
  useEffect(() => { autoEcoCallbackRef.current = onAutoEcoTrigger; }, [onAutoEcoTrigger]);

  const initRain = useCallback((width: number, height: number, cfg: RainConfig) => {
    const countMap: Record<RainAmount, number> = { low: 7, medium: 15, high: 24 };
    const count = countMap[cfg.amount] ?? 15;
    const shapes: RainShape[] = [];

    for (let i = 0; i < count; i++) {
      let kind: 0 | 1 | 2 = (i % 3) as 0 | 1 | 2;
      if (cfg.shape === "tetra") kind = 0;
      else if (cfg.shape === "octa") kind = 1;
      else if (cfg.shape === "cube") kind = 2;

      shapes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        z: 0.65 + Math.random() * 0.75,
        vy: 18 + Math.random() * 24,
        vx: (Math.random() - 0.5) * 9,
        baseScale: 24 + Math.random() * 22,
        rx: Math.random() * Math.PI * 2,
        ry: Math.random() * Math.PI * 2,
        rz: Math.random() * Math.PI * 2,
        vrx: (Math.random() - 0.5) * 0.9,
        vry: (Math.random() - 0.5) * 0.9,
        vrz: (Math.random() - 0.5) * 0.6,
        kind,
        tintAlt: i % 3 === 0,
      });
    }
    rainRef.current = shapes;
  }, []);

  const initGeometry = useCallback(
    (width: number, height: number) => {
      const curMode = modeRef.current;
      const curDensity = densityRef.current;
      const points: Point[] = [];
      const polygons: PolygonShape[] = [];
      pulsesRef.current = [];

      const densityConfig: Record<
        CanvasDensity,
        { stepMult: number; ringCount: number; hexMult: number; maxCols: number; maxRows: number; neuralCount: number }
      > = {
        low: { stepMult: 1.65, ringCount: 6, hexMult: 1.48, maxCols: 10, maxRows: 7, neuralCount: 38 },
        medium: { stepMult: 1.15, ringCount: 8, hexMult: 1.1, maxCols: 14, maxRows: 10, neuralCount: 62 },
        high: { stepMult: 0.85, ringCount: 11, hexMult: 0.85, maxCols: 18, maxRows: 12, neuralCount: 90 },
      };
      const cfg = densityConfig[curDensity] || densityConfig.medium;

      if (curMode === "neural") {
        // Pure floating AI neural constellation (NO triangle backdrop!)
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
        // Flowing 3D-projected Energy Wave Ribbons (stores ribbon rows, no triangles)
        const ribbonCount = curDensity === "low" ? 7 : curDensity === "high" ? 13 : 10;
        const cols = curDensity === "low" ? 20 : curDensity === "high" ? 34 : 26;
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
              radius: r, // ribbon index
              angle: cols + 1, // row stride
            });
          }
        }
      } else if (curMode === "vortex") {
        // Polar Spiral Galaxy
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
        // Futuristic Honeycomb Grid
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
                phase: (r * 0.6 + c * 0.4),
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
        // Core (Classic Connected Low-Poly) vs Shards (Shattered Floating Crystal Islands!)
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
        ecoActive: curDensity === "low",
      });
    },
    []
  );

  // Re-init geometry when mode, density, or reset changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    initGeometry(canvas.width, canvas.height);
  }, [mode, density, resetSignal, initGeometry]);

  // Re-init 3D rain shapes only when amount, shape type, or reset changes (keeps size/style smooth in-place!)
  const rainAmount = rainConfig.amount;
  const rainShape = rainConfig.shape;
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    initRain(canvas.width, canvas.height, {
      ...rainConfigRef.current,
      amount: rainAmount,
      shape: rainShape,
    });
  }, [rainAmount, rainShape, resetSignal, initRain]);

  // Main optimized render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);
    let resizeTimer: ReturnType<typeof setTimeout> | null = null;

    initGeometry(width, height);
    initRain(width, height, rainConfigRef.current);

    const spawnClickEffect = (cx: number, cy: number, celebratory: boolean) => {
      const fx = clickFxRef.current;
      if (fx === "off") return;

      // Always add expanding neon shockwave ring
      ringsRef.current.push({
        x: cx,
        y: cy,
        radius: 10,
        maxRadius: celebratory ? 460 : 320,
        alpha: 0.78,
        hueShift: celebratory ? 60 : 0,
      });

      // Blast nearby falling 3D shapes outward + spin them!
      const rain = rainRef.current;
      for (let i = 0; i < rain.length; i++) {
        const s = rain[i];
        const dx = s.x - cx;
        const dy = s.y - cy;
        const distSq = dx * dx + dy * dy;
        if (distSq < 280 * 280 && distSq > 1) {
          const dist = Math.sqrt(distSq);
          const impulse = (1 - dist / 280) * (celebratory ? 260 : 185);
          s.vx += (dx / dist) * impulse;
          s.vy += (dy / dist) * impulse * 0.65;
          s.vrx += (Math.random() - 0.5) * 4.5;
          s.vry += (Math.random() - 0.5) * 4.5;
        }
      }

      // Push nearby mesh vertices immediately
      const pts = pointsRef.current;
      const blastR = celebratory ? 300 : 220;
      const blastRSq = blastR * blastR;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const dx = p.x - cx;
        const dy = p.y - cy;
        const distSq = dx * dx + dy * dy;
        if (distSq < blastRSq && distSq > 1) {
          const dist = Math.sqrt(distSq);
          const force = (1 - dist / blastR) * (celebratory ? 280 : 190);
          p.vx += (dx / dist) * force;
          p.vy += (dy / dist) * force;
        }
      }

      // Spawn glowing low-poly burst sparks!
      if (fx === "burst" || celebratory) {
        const count = celebratory ? 28 : 16;
        const baseHue = liveColorRef.current.hueBase;
        for (let i = 0; i < count; i++) {
          const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
          const speed = (celebratory ? 110 : 75) + Math.random() * (celebratory ? 240 : 165);
          burstsRef.current.push({
            x: cx,
            y: cy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - (celebratory ? 45 : 20),
            size: 4 + Math.random() * 6,
            angle: Math.random() * Math.PI * 2,
            vAngle: (Math.random() - 0.5) * 8,
            life: 0,
            maxLife: 0.65 + Math.random() * 0.45,
            hue: celebratory ? (baseHue + i * 24) % 360 : (baseHue + (Math.random() - 0.5) * 55 + 360) % 360,
          });
        }
        // Cap particles for constant 60fps
        if (burstsRef.current.length > 90) {
          burstsRef.current = burstsRef.current.slice(-90);
        }
      }
    };

    const isInteractiveControl = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      return Boolean(target.closest("button, a, input, textarea, select, [role='button']"));
    };

    const handleResize = () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (!canvas) return;
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
        initGeometry(width, height);
        initRain(width, height, rainConfigRef.current);
      }, 120);
    };

    const handlePointerMove = (e: PointerEvent) => {
      mouseRef.current.x = e.clientX;
      mouseRef.current.y = e.clientY;
      mouseRef.current.active = true;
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
      spawnClickEffect(e.clientX, e.clientY, false);
    };

    const handleDblClick = (e: MouseEvent) => {
      if (isInteractiveControl(e.target)) return;
      spawnClickEffect(e.clientX, e.clientY, true);
    };

    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null) return;
      gyroRef.current.nx = Math.min(1, Math.max(0, (e.gamma + 40) / 80));
      gyroRef.current.ny = Math.min(1, Math.max(0, (e.beta - 10) / 70));
      gyroRef.current.active = true;
    };

    window.addEventListener("resize", handleResize, { passive: true });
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
    let dynamicHue = liveColorRef.current.hueBase;
    let lowFpsStreak = 0;
    let autoEcoNotified = false;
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

    // 3D Falling Polyhedra Renderer (supports size, shape, wireframe OR Z-sorted translucent faces!)
    const draw3DRain = (dt: number, lc: LiveColorState, isPaused: boolean) => {
      const cfg = rainConfigRef.current;
      if (!cfg.enabled) return;

      const shapes = rainRef.current;
      const sizeMult = cfg.size === "sm" ? 0.65 : cfg.size === "lg" ? 1.48 : 1.05;
      const isFilled = cfg.style === "filled" && !wireframeRef.current;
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
          // Gentle gravity pull when holding pointer down
          if (mouse.down) {
            const dx = mouse.x - s.x;
            const dy = mouse.y - s.y;
            const dSq = dx * dx + dy * dy;
            if (dSq < 340 * 340 && dSq > 400) {
              const d = Math.sqrt(dSq);
              s.vx += (dx / d) * 180 * dt;
              s.vy += (dy / d) * 180 * dt;
            }
          }

          // Smoothly relax velocities back toward gentle downward drift
          s.vx *= Math.pow(0.96, dt * 60);
          s.vy = lerp(s.vy, 22 + s.z * 16, Math.min(1, dt * 1.4));
          s.vrx = lerp(s.vrx, Math.sign(s.vrx || 1) * 0.55, Math.min(1, dt * 1.2));
          s.vry = lerp(s.vry, Math.sign(s.vry || 1) * 0.55, Math.min(1, dt * 1.2));

          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.rx += s.vrx * dt;
          s.ry += s.vry * dt;
          s.rz += s.vrz * dt;

          const pad = 90;
          if (s.y > height + pad) {
            s.y = -pad;
            s.x = Math.random() * width;
            s.vx = (Math.random() - 0.5) * 10;
          } else if (s.y < -pad * 1.5) {
            s.y = height + pad * 0.5;
          }
          if (s.x < -pad) s.x = width + pad * 0.8;
          else if (s.x > width + pad) s.x = -pad * 0.8;
        }

        const verts = POLY_VERTS[s.kind];
        const edges = POLY_EDGES[s.kind];
        const faces = POLY_FACES[s.kind];
        const cosX = Math.cos(s.rx), sinX = Math.sin(s.rx);
        const cosY = Math.cos(s.ry), sinY = Math.sin(s.ry);
        const cosZ = Math.cos(s.rz), sinZ = Math.sin(s.rz);
        const scale = s.baseScale * s.z * sizeMult;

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
          projX[v] = s.x + x3 * scale * pScale;
          projY[v] = s.y + y3 * scale * pScale;
          rotZ[v] = z2;
        }

        const cr = s.tintAlt ? r2 : r1;
        const cg = s.tintAlt ? g2 : g1;
        const cb = s.tintAlt ? b2 : b1;

        // Optional translucent low-poly 3D faces (sorted back-to-front by Z)
        if (isFilled) {
          const sortedFaces = faces
            .map((f, fIdx) => {
              let avgZ = 0;
              for (let k = 0; k < f.length; k++) avgZ += rotZ[f[k]];
              return { f, avgZ: avgZ / f.length, fIdx };
            })
            .sort((a, b) => a.avgZ - b.avgZ);

          for (let fi = 0; fi < sortedFaces.length; fi++) {
            const { f, avgZ } = sortedFaces[fi];
            const shade = Math.max(0.06, Math.min(0.28, 0.14 + avgZ * 0.1));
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

        // Crisp glowing wireframe edges
        const edgeAlpha = Math.min(0.92, 0.45 + s.z * 0.34);
        ctx.lineWidth = s.z > 1.05 ? 1.5 : 1.15;
        ctx.strokeStyle = `rgba(${cr},${cg},${cb},${edgeAlpha.toFixed(2)})`;
        ctx.beginPath();
        for (let e = 0; e < edges.length; e++) {
          const [a, b] = edges[e];
          ctx.moveTo(projX[a], projY[a]);
          ctx.lineTo(projX[b], projY[b]);
        }
        ctx.stroke();
      }
    };

    const render = (time: number) => {
      rafRef.current = requestAnimationFrame(render);
      if (hidden) return;

      const isPaused = pausedRef.current;
      const dt = Math.min((time - lastTime) / 1000, 0.05);
      lastTime = time;
      frameCount++;

      // 1. Telemetry & Auto-Eco Governor
      if (time - lastFpsUpdate >= 1000) {
        const measuredFps = isPaused ? 0 : frameCount;
        publishCanvasTelemetry({
          fps: measuredFps,
          vertexCount: pointsRef.current.length,
          polygonCount: polygonsRef.current.length || pointsRef.current.length,
          paused: isPaused,
          ecoActive: densityRef.current === "low",
        });

        if (!isPaused && densityRef.current !== "low" && !autoEcoNotified) {
          if (measuredFps > 0 && measuredFps < 26) {
            lowFpsStreak++;
            if (lowFpsStreak >= 3) {
              autoEcoNotified = true;
              autoEcoCallbackRef.current?.();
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

      // Dynamic Light Source (Mouse -> Mobile Gyro -> Ambient Orbit)
      let lightX: number;
      let lightY: number;
      if (mouse.active) {
        lightX = mouse.x;
        lightY = mouse.y;
      } else if (gyroRef.current.active) {
        lightX = gyroRef.current.nx * width;
        lightY = gyroRef.current.ny * height;
      } else {
        lightX = width * (0.52 + Math.cos(timeSec * 0.28) * 0.28);
        lightY = height * (0.36 + Math.sin(timeSec * 0.34) * 0.22);
      }

      const sr = lc.strokeRgb[0] | 0;
      const sg = lc.strokeRgb[1] | 0;
      const sb = lc.strokeRgb[2] | 0;
      const ar = lc.altRgb[0] | 0;
      const ag = lc.altRgb[1] | 0;
      const ab = lc.altRgb[2] | 0;

      // GPU-cheap Neon Glow Halo
      if (activeEffects.glow) {
        const gr = lc.glowRgb[0] | 0;
        const gg = lc.glowRgb[1] | 0;
        const gb = lc.glowRgb[2] | 0;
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
        !isDynamicFlow && curPalette === "aurora" ? Math.sin(timeSec * 0.45) * 45 : 0;
      const glowBoost = activeEffects.glow ? 0.25 : 0;

      // ============================================================
      // MODE A: PURE AI NEURAL NETWORK (NO TRIANGLE GRID!)
      // ============================================================
      if (curMode === "neural") {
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

        // Draw glowing synaptic axons + spawn electrical pulses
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

              // Randomly spawn live firing synapse pulse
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

        // Draw live traveling electrical signal packets
        const nextPulses: SignalPulse[] = [];
        for (let i = 0; i < pulsesRef.current.length; i++) {
          const pulse = pulsesRef.current[i];
          if (!isPaused) pulse.t += pulse.speed * dt;
          if (pulse.t < 1 && points[pulse.fromIdx] && points[pulse.toIdx]) {
            const a = points[pulse.fromIdx];
            const b = points[pulse.toIdx];
            const px = a.x + (b.x - a.x) * pulse.t;
            const py = a.y + (b.y - a.y) * pulse.t;
            ctx.fillStyle = `rgba(${ar},${ag},${ab},0.95)`;
            ctx.beginPath();
            ctx.arc(px, py, 2.8, 0, Math.PI * 2);
            ctx.fill();
            nextPulses.push(pulse);
          }
        }
        pulsesRef.current = nextPulses;

        // Draw glowing neural nodes
        for (let i = 0; i < points.length; i++) {
          const p = points[i];
          const light = Math.max(0, 1 - Math.hypot(p.x - lightX, p.y - lightY) * invMaxLight);
          const r = (p.nodeSize ?? 3) * (doPulse ? pulseScale : 1) * (0.9 + light * 0.55);
          // Outer halo ring
          ctx.strokeStyle = `rgba(${ar},${ag},${ab},${(0.2 + light * 0.5).toFixed(2)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r + 3.5, 0, Math.PI * 2);
          ctx.stroke();
          // Core neuron
          ctx.fillStyle = `rgba(${sr},${sg},${sb},${(0.55 + light * 0.45).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // ============================================================
      // MODE B: FLOWING 3D ENERGY WAVE RIBBONS (NO TRIANGLE GRID!)
      // ============================================================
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

            // Cursor magnetic wave swell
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

          // Luminous wave stroke
          const hue = (lc.hueBase + depthRatio * 55 + auroraShift) % 360;
          const strokeAlpha = 0.34 + depthRatio * 0.48 + glowBoost * 0.2;
          ctx.lineWidth = isWire ? 1.4 : 1.8 + depthRatio * 1.1;
          ctx.strokeStyle = `hsla(${hue | 0}, 82%, 58%, ${Math.min(0.95, strokeAlpha).toFixed(2)})`;
          ctx.stroke();

          // Soft translucent gradient fill below ribbon (if not wireframe)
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

      // ============================================================
      // MODES C/D/E/F: CORE LOW-POLY | HONEYCOMB | CRYSTAL SHARDS | VORTEX
      // ============================================================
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
                const dir = mouse.down ? -1.4 : 1; // Hold = gravity pull, hover = gentle push!
                const force = (1 - dist / maxDist) * 38 * dir;
                mfx = (dx / dist) * force;
                mfy = (dy / dist) * force;
              }
            }

            const ax = (targetX + mfx - p.x) * 8.5;
            const ay = (targetY + mfy - p.y) * 8.5;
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

          // Shards mode shrinks each crystal around its centroid -> distinct floating crystal islands!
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
            // Directional specular glint makes low-poly facets pop!
            const facetAngleGlint =
              isShards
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
              Math.max(5, (6 + poly.colorSeed * 7 + light * (25 + glowBoost * 28) + facetAngleGlint) | 0)
            );
            const alpha = isShards ? (0.35 + light * 0.52).toFixed(2) : (0.42 + light * 0.44).toFixed(2);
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

          // Honeycomb inner glowing concentric mini-hex + core dot!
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

        // Vortex glowing core singularity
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

      // ============================================================
      // LAYER 2: CUSTOMIZABLE 3D FALLING POLYHEDRA
      // ============================================================
      draw3DRain(dt, lc, isPaused);

      // ============================================================
      // LAYER 3: INTERACTIVE CLICK SHOCKWAVES & LOW-POLY COLOR BURSTS
      // ============================================================
      if (ringsRef.current.length > 0) {
        const nextRings: ShockRing[] = [];
        for (let i = 0; i < ringsRef.current.length; i++) {
          const ring = ringsRef.current[i];
          if (!isPaused) {
            ring.radius += 540 * dt;
            ring.alpha = Math.max(0, 1 - ring.radius / ring.maxRadius) * 0.65;
          }
          if (ring.radius < ring.maxRadius && ring.alpha > 0.01) {
            const hue = (lc.hueBase + ring.hueShift) % 360;
            ctx.strokeStyle = `hsla(${hue | 0}, 85%, 62%, ${ring.alpha.toFixed(2)})`;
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
            b.vy += 170 * dt; // subtle gravity arc
            b.vx *= 0.97;
            b.angle += b.vAngle * dt;
          }
          if (b.life < b.maxLife) {
            const alpha = Math.max(0, 1 - b.life / b.maxLife);
            ctx.save();
            ctx.translate(b.x, b.y);
            ctx.rotate(b.angle);
            ctx.fillStyle = `hsla(${b.hue | 0}, 88%, 62%, ${(alpha * 0.88).toFixed(2)})`;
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
  }, [initGeometry, initRain, interactive]);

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
