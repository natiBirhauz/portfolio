"use client";

import { useEffect, useRef, useCallback } from "react";
import { publishCanvasTelemetry } from "../lib/canvasTelemetry";

export type CanvasAIMode =
  | "core"      // Classic Low-Poly triangles with dynamic cursor light
  | "hexagons"  // Hexagonal honeycomb mesh
  | "shards"    // Sharp crystalline facets
  | "neural"    // Synaptic constellation with laser linkages
  | "quantum"   // Liquid harmonic waves
  | "vortex";   // Smooth polar spiral vortex

export type CanvasDensity = "low" | "medium" | "high";

export type CanvasPalette =
  | "emerald"   // Signature emerald & teal
  | "cyan"      // Cyber cyan & electric blue
  | "violet"    // Neon amethyst & magenta
  | "amber"     // Solar gold & ember
  | "aurora"    // Dynamic multi-spectrum flow
  | "mono";     // Architectural silver & obsidian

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
}

interface PolygonShape {
  indices: number[];
  colorSeed: number;
}

interface RainShape {
  x: number;
  y: number;
  z: number;
  vy: number;
  vx: number;
  size: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  vrz: number;
  kind: 0 | 1 | 2; // 0 = tetra, 1 = octa, 2 = cube
  tintAlt: boolean;
}

interface PaletteSpec {
  hueBase: number;
  hueSpread: number;
  satBase: number;
  satLightBoost: number;
  strokeRgb: [number, number, number];
  altRgb: [number, number, number];
  glowRgb: [number, number, number];
}

export const PALETTE_SPECS: Record<CanvasPalette, PaletteSpec> = {
  emerald: {
    hueBase: 156,
    hueSpread: 26,
    satBase: 26,
    satLightBoost: 46,
    strokeRgb: [16, 185, 129],
    altRgb: [56, 189, 248],
    glowRgb: [16, 185, 129],
  },
  cyan: {
    hueBase: 192,
    hueSpread: 28,
    satBase: 32,
    satLightBoost: 50,
    strokeRgb: [6, 182, 212],
    altRgb: [96, 165, 250],
    glowRgb: [34, 211, 238],
  },
  violet: {
    hueBase: 266,
    hueSpread: 38,
    satBase: 34,
    satLightBoost: 48,
    strokeRgb: [168, 85, 247],
    altRgb: [236, 72, 153],
    glowRgb: [192, 132, 252],
  },
  amber: {
    hueBase: 34,
    hueSpread: 20,
    satBase: 36,
    satLightBoost: 48,
    strokeRgb: [245, 158, 11],
    altRgb: [249, 115, 22],
    glowRgb: [251, 191, 36],
  },
  aurora: {
    hueBase: 158,
    hueSpread: 115,
    satBase: 32,
    satLightBoost: 48,
    strokeRgb: [20, 184, 166],
    altRgb: [168, 85, 247],
    glowRgb: [45, 212, 191],
  },
  mono: {
    hueBase: 215,
    hueSpread: 10,
    satBase: 6,
    satLightBoost: 10,
    strokeRgb: [212, 212, 216],
    altRgb: [161, 161, 170],
    glowRgb: [228, 228, 231],
  },
};

// Static unit 3D wireframe polyhedra (replaces heavy Three.js WebGL context)
const POLY_VERTS: Array<Array<[number, number, number]>> = [
  // Tetrahedron
  [
    [0, 1, 0],
    [-0.94, -0.33, 0.54],
    [0.94, -0.33, 0.54],
    [0, -0.33, -1.08],
  ],
  // Octahedron
  [
    [0, 1, 0],
    [0, -1, 0],
    [1, 0, 0],
    [-1, 0, 0],
    [0, 0, 1],
    [0, 0, -1],
  ],
  // Cube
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

interface Props {
  mode?: CanvasAIMode;
  palette?: CanvasPalette;
  density?: CanvasDensity;
  effects?: CanvasEffects;
  wireframeOnly?: boolean;
  show3DRain?: boolean;
  paused?: boolean;
  resetSignal?: number;
  onAutoEcoTrigger?: () => void;
  interactive?: boolean;
}

export default function LowPolyCanvas({
  mode = "core",
  palette = "emerald",
  density = "medium",
  effects = {
    glow: false,
    motionSmear: false,
    pulse: false,
    pixelate: false,
  },
  wireframeOnly = false,
  show3DRain = true,
  paused = false,
  resetSignal = 0,
  onAutoEcoTrigger,
  interactive = true,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const modeRef = useRef<CanvasAIMode>(mode);
  const paletteRef = useRef<CanvasPalette>(palette);
  const densityRef = useRef<CanvasDensity>(density);
  const effectsRef = useRef<CanvasEffects>(effects);
  const wireframeRef = useRef<boolean>(wireframeOnly);
  const show3DRainRef = useRef<boolean>(show3DRain);
  const pausedRef = useRef<boolean>(paused);
  const autoEcoCallbackRef = useRef(onAutoEcoTrigger);

  const mouseRef = useRef({
    x: -1000,
    y: -1000,
    active: false,
    clickX: -1000,
    clickY: -1000,
    clickTime: 0,
  });

  const pointsRef = useRef<Point[]>([]);
  const polygonsRef = useRef<PolygonShape[]>([]);
  const rainRef = useRef<RainShape[]>([]);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    paletteRef.current = palette;
  }, [palette]);

  useEffect(() => {
    densityRef.current = density;
  }, [density]);

  useEffect(() => {
    effectsRef.current = effects;
  }, [effects]);

  useEffect(() => {
    wireframeRef.current = wireframeOnly;
  }, [wireframeOnly]);

  useEffect(() => {
    show3DRainRef.current = show3DRain;
  }, [show3DRain]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    autoEcoCallbackRef.current = onAutoEcoTrigger;
  }, [onAutoEcoTrigger]);

  const initRain = useCallback((width: number, height: number, curDensity: CanvasDensity) => {
    const count = curDensity === "low" ? 6 : curDensity === "high" ? 13 : 9;
    const shapes: RainShape[] = [];
    for (let i = 0; i < count; i++) {
      shapes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        z: 0.55 + Math.random() * 0.75,
        vy: 14 + Math.random() * 18,
        vx: (Math.random() - 0.5) * 6,
        size: 16 + Math.random() * 20,
        rx: Math.random() * Math.PI * 2,
        ry: Math.random() * Math.PI * 2,
        rz: Math.random() * Math.PI * 2,
        vrx: (Math.random() - 0.5) * 0.7,
        vry: (Math.random() - 0.5) * 0.7,
        vrz: (Math.random() - 0.5) * 0.5,
        kind: (i % 3) as 0 | 1 | 2,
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

      // Capped, hardware-friendly density steps so slow GPUs never choke
      const densityConfig: Record<
        CanvasDensity,
        { stepMult: number; ringCount: number; hexMult: number; maxCols: number; maxRows: number }
      > = {
        low: { stepMult: 1.65, ringCount: 6, hexMult: 1.5, maxCols: 10, maxRows: 7 },
        medium: { stepMult: 1.15, ringCount: 8, hexMult: 1.12, maxCols: 14, maxRows: 10 },
        high: { stepMult: 0.85, ringCount: 11, hexMult: 0.86, maxCols: 19, maxRows: 13 },
      };
      const cfg = densityConfig[curDensity] || densityConfig.medium;

      if (curMode === "vortex") {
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
          const pointsInRing = Math.min(28, Math.max(8, r * 4));
          ringStarts.push(points.length);
          ringCounts.push(pointsInRing);

          for (let a = 0; a < pointsInRing; a++) {
            const baseAngle = (a / pointsInRing) * Math.PI * 2 + r * 0.35;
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
              speed: 0.85,
              radius,
              angle: baseAngle,
            });
          }
        }

        // Clean ring-to-ring triangulation (no overlapping mess)
        const firstRingStart = ringStarts[1];
        const firstRingCount = ringCounts[1];
        for (let a = 0; a < firstRingCount; a++) {
          const p1 = firstRingStart + a;
          const p2 = firstRingStart + ((a + 1) % firstRingCount);
          polygons.push({ indices: [0, p1, p2], colorSeed: a / firstRingCount });
        }

        for (let r = 2; r <= rings; r++) {
          const outerStart = ringStarts[r];
          const outerCount = ringCounts[r];
          const innerStart = ringStarts[r - 1];
          const innerCount = ringCounts[r - 1];

          for (let a = 0; a < outerCount; a++) {
            const o1 = outerStart + a;
            const o2 = outerStart + ((a + 1) % outerCount);
            const i1 = innerStart + Math.floor((a / outerCount) * innerCount) % innerCount;
            const i2 = innerStart + Math.floor(((a + 1) / outerCount) * innerCount) % innerCount;
            polygons.push({ indices: [o1, o2, i1], colorSeed: (a % 8) / 8 });
            if (i1 !== i2) {
              polygons.push({ indices: [o2, i2, i1], colorSeed: ((a + 3) % 8) / 8 });
            }
          }
        }
      } else if (curMode === "hexagons") {
        const baseHexSize = Math.max(54, Math.min(width, height) / 12);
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
              const px = centerX + hexSize * Math.cos(angle);
              const py = centerY + hexSize * Math.sin(angle);
              points.push({
                baseX: px,
                baseY: py,
                x: px,
                y: py,
                vx: 0,
                vy: 0,
                phase: (r + c + i) * 0.45,
                speed: 0.9,
              });
            }

            polygons.push({
              indices: [
                startIdx,
                startIdx + 1,
                startIdx + 2,
                startIdx + 3,
                startIdx + 4,
                startIdx + 5,
              ],
              colorSeed: Math.random(),
            });
          }
        }
      } else {
        // Low-Poly Delaunay Jitter (Core, Shards, Neural, Quantum)
        const baseStep = curMode === "shards" ? 105 : 128;
        const stepSize = Math.max(64, baseStep * cfg.stepMult);
        const cols = Math.min(cfg.maxCols, Math.max(6, Math.floor(width / stepSize)));
        const rows = Math.min(cfg.maxRows, Math.max(5, Math.floor(height / stepSize)));
        const stepX = width / cols;
        const stepY = height / rows;

        for (let r = 0; r <= rows; r++) {
          for (let c = 0; c <= cols; c++) {
            const isBorder = r === 0 || r === rows || c === 0 || c === cols;
            const jitterFactor = curMode === "shards" ? 0.9 : 0.68;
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

            if ((r + c) % 2 === 0) {
              polygons.push({ indices: [i1, i2, i3], colorSeed: Math.random() });
              polygons.push({ indices: [i2, i4, i3], colorSeed: Math.random() });
            } else {
              polygons.push({ indices: [i1, i4, i3], colorSeed: Math.random() });
              polygons.push({ indices: [i1, i2, i4], colorSeed: Math.random() });
            }
          }
        }
      }

      pointsRef.current = points;
      polygonsRef.current = polygons;
      initRain(width, height, curDensity);

      publishCanvasTelemetry({
        fps: pausedRef.current ? 0 : 60,
        vertexCount: points.length,
        polygonCount: polygons.length,
        paused: pausedRef.current,
        ecoActive: curDensity === "low",
      });
    },
    [initRain]
  );

  // Re-init geometry whenever mode, density, or resetSignal changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    initGeometry(canvas.width, canvas.height);
  }, [mode, density, resetSignal, initGeometry]);

  // Main optimized render lifecycle
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);
    let resizeTimer: ReturnType<typeof setTimeout> | null = null;
    initGeometry(width, height);

    const handleResize = () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (!canvas) return;
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
        initGeometry(width, height);
      }, 120);
    };

    const handlePointerMove = (e: PointerEvent) => {
      mouseRef.current.x = e.clientX;
      mouseRef.current.y = e.clientY;
      mouseRef.current.active = true;
    };

    const handlePointerLeave = () => {
      mouseRef.current.active = false;
    };

    const handleClick = (e: MouseEvent) => {
      mouseRef.current.clickX = e.clientX;
      mouseRef.current.clickY = e.clientY;
      mouseRef.current.clickTime = performance.now();
    };

    window.addEventListener("resize", handleResize, { passive: true });
    if (interactive) {
      window.addEventListener("pointermove", handlePointerMove, { passive: true });
      window.addEventListener("pointerleave", handlePointerLeave, { passive: true });
      window.addEventListener("click", handleClick, { passive: true });
    }

    let lastTime = performance.now();
    let frameCount = 0;
    let lastFpsUpdate = lastTime;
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

    const draw3DWireframeRain = (dt: number, spec: PaletteSpec, isPaused: boolean) => {
      const shapes = rainRef.current;
      const [r1, g1, b1] = spec.strokeRgb;
      const [r2, g2, b2] = spec.altRgb;

      ctx.lineWidth = 1;
      for (let i = 0; i < shapes.length; i++) {
        const s = shapes[i];
        if (!isPaused) {
          s.y += s.vy * dt;
          s.x += s.vx * dt;
          s.rx += s.vrx * dt;
          s.ry += s.vry * dt;
          s.rz += s.vrz * dt;

          if (s.y > height + 50) {
            s.y = -45;
            s.x = Math.random() * width;
          } else if (s.x < -50) {
            s.x = width + 40;
          } else if (s.x > width + 50) {
            s.x = -40;
          }
        }

        const verts = POLY_VERTS[s.kind];
        const edges = POLY_EDGES[s.kind];
        const cosX = Math.cos(s.rx), sinX = Math.sin(s.rx);
        const cosY = Math.cos(s.ry), sinY = Math.sin(s.ry);
        const cosZ = Math.cos(s.rz), sinZ = Math.sin(s.rz);
        const scale = s.size * s.z;

        const projX: number[] = new Array(verts.length);
        const projY: number[] = new Array(verts.length);

        for (let v = 0; v < verts.length; v++) {
          const [vx, vy, vz] = verts[v];
          // Rotate X
          const y1 = vy * cosX - vz * sinX;
          const z1 = vy * sinX + vz * cosX;
          // Rotate Y
          const x2 = vx * cosY + z1 * sinY;
          const z2 = -vx * sinY + z1 * cosY;
          // Rotate Z
          const x3 = x2 * cosZ - y1 * sinZ;
          const y3 = x2 * sinZ + y1 * cosZ;
          // Perspective
          const pScale = 3.2 / (3.2 + z2 * 0.45);
          projX[v] = s.x + x3 * scale * pScale;
          projY[v] = s.y + y3 * scale * pScale;
        }

        const alpha = 0.22 + s.z * 0.22;
        ctx.strokeStyle = s.tintAlt
          ? `rgba(${r2},${g2},${b2},${alpha.toFixed(2)})`
          : `rgba(${r1},${g1},${b1},${alpha.toFixed(2)})`;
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

      // Telemetry publish (no full-page React re-render!)
      if (time - lastFpsUpdate >= 1000) {
        const measuredFps = isPaused ? 0 : frameCount;
        publishCanvasTelemetry({
          fps: measuredFps,
          vertexCount: pointsRef.current.length,
          polygonCount: polygonsRef.current.length,
          paused: isPaused,
          ecoActive: densityRef.current === "low",
        });

        // Smart FPS Governor: auto-step down to Eco if sustained < 26 FPS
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

      const curMode = modeRef.current;
      const curPalette = paletteRef.current;
      const spec = PALETTE_SPECS[curPalette] || PALETTE_SPECS.emerald;
      const isWire = wireframeRef.current;
      const activeEffects = effectsRef.current;
      const points = pointsRef.current;
      const polygons = polygonsRef.current;
      const mouse = mouseRef.current;

      // Clear or Motion Trail
      if (activeEffects.motionSmear && !isPaused) {
        ctx.fillStyle = "rgba(9, 9, 11, 0.24)";
        ctx.fillRect(0, 0, width, height);
      } else {
        ctx.clearRect(0, 0, width, height);
      }

      const clickElapsed = (time - mouse.clickTime) / 1000;
      const shockwaveRadius = clickElapsed < 1.5 ? clickElapsed * 620 : -1;

      // 1. Physics Update (uses squared-distance early exit to skip Math.sqrt)
      if (!isPaused) {
        const maxDist = curMode === "shards" ? 155 : 210;
        const maxDistSq = maxDist * maxDist;
        const vortexDistSq = 250 * 250;
        const centerX = width * 0.5;
        const centerY = height * 0.5;
        const phaseMult = curMode === "quantum" ? 2.6 : 1.1;
        const amp =
          curMode === "quantum"
            ? 17
            : curMode === "shards"
            ? 4
            : curMode === "hexagons"
            ? 5
            : 8.5;

        for (let i = 0; i < points.length; i++) {
          const p = points[i];

          if (curMode === "vortex") {
            const r = p.radius ?? 0;
            // Fixed dt-based angular velocity (eliminates runaway acceleration bug)
            p.angle = (p.angle ?? 0) + dt * (0.28 / (1 + r * 0.0025));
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
                const spinForce = (1 - dist / 250) * 28;
                mfx = (-dy / dist) * spinForce - (dx / dist) * 10;
                mfy = (dx / dist) * spinForce - (dy / dist) * 10;
              }
            }

            p.x += (targetX + mfx - p.x) * 0.09;
            p.y += (targetY + mfy - p.y) * 0.09;
            continue;
          }

          p.phase += p.speed * dt * phaseMult;
          const targetX = p.baseX + Math.sin(p.phase) * amp;
          const targetY = p.baseY + Math.cos(p.phase * 0.8) * amp;

          let mfx = 0;
          let mfy = 0;

          if (mouse.active) {
            const dx = p.x - mouse.x;
            const dy = p.y - mouse.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < maxDistSq && distSq > 1) {
              const dist = Math.sqrt(distSq);
              const force = (1 - dist / maxDist) * 34;
              mfx = (dx / dist) * force;
              mfy = (dy / dist) * force;
            }
          }

          if (shockwaveRadius > 0) {
            const dx = p.x - mouse.clickX;
            const dy = p.y - mouse.clickY;
            const minBand = Math.max(0, shockwaveRadius - 85);
            const maxBand = shockwaveRadius + 85;
            const distSq = dx * dx + dy * dy;
            if (distSq >= minBand * minBand && distSq <= maxBand * maxBand && distSq > 1) {
              const dist = Math.sqrt(distSq);
              const diff = Math.abs(dist - shockwaveRadius);
              const waveForce = Math.sin((1 - diff / 85) * Math.PI * 0.5) * 24;
              mfx += (dx / dist) * waveForce;
              mfy += (dy / dist) * waveForce;
            }
          }

          const ax = (targetX + mfx - p.x) * 8.5;
          const ay = (targetY + mfy - p.y) * 8.5;
          p.vx = (p.vx + ax * dt) * 0.74;
          p.vy = (p.vy + ay * dt) * 0.74;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
        }
      }

      // 2. Fast GPU-friendly Neon Glow Halo (replaces per-polygon ctx.shadowBlur!)
      const lightX = mouse.active ? mouse.x : width * 0.72;
      const lightY = mouse.active ? mouse.y : height * 0.28;
      if (activeEffects.glow) {
        const [gr, gg, gb] = spec.glowRgb;
        const grad = ctx.createRadialGradient(lightX, lightY, 10, lightX, lightY, 340);
        grad.addColorStop(0, `rgba(${gr},${gg},${gb},0.20)`);
        grad.addColorStop(0.5, `rgba(${gr},${gg},${gb},0.07)`);
        grad.addColorStop(1, `rgba(${gr},${gg},${gb},0)`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }

      // 3. Draw Polygons (zero shadowBlur inside loop!)
      const maxLight = Math.max(width, height) * 0.82;
      const invMaxLight = 1 / maxLight;
      const pulseScale = activeEffects.pulse ? 1 + Math.sin(time * 0.0032) * 0.075 : 1;
      const doPulse = activeEffects.pulse;
      const doPixel = activeEffects.pixelate;
      const timeSec = time * 0.001;
      const auroraShift = curPalette === "aurora" ? Math.sin(timeSec * 0.45) * 40 : 0;
      const quantumShift = curMode === "quantum" ? Math.sin(timeSec * 1.1) * 18 : 0;
      const [sr, sg, sb] = spec.strokeRgb;
      const glowBoost = activeEffects.glow ? 0.22 : 0;

      ctx.lineWidth = isWire ? 1.05 : curMode === "shards" ? 0.85 : 0.65;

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

        ctx.beginPath();
        for (let k = 0; k < len; k++) {
          const pt = points[idxs[k]];
          let px = pt.x;
          let py = pt.y;
          if (doPulse) {
            px = cx + (px - cx) * pulseScale;
            py = cy + (py - cy) * pulseScale;
          }
          if (doPixel) {
            px = Math.round(px / 14) * 14;
            py = Math.round(py / 14) * 14;
          }
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();

        if (!isWire) {
          const hue =
            (spec.hueBase + poly.colorSeed * spec.hueSpread + auroraShift + quantumShift + 360) %
            360;
          const sat = (spec.satBase + light * spec.satLightBoost) | 0;
          const lum = (6 + poly.colorSeed * 5 + light * (24 + glowBoost * 28)) | 0;
          const alpha = (0.42 + light * 0.42).toFixed(2);
          ctx.fillStyle = `hsla(${hue | 0},${sat}%,${lum}%,${alpha})`;
          ctx.fill();
        }

        const strokeAlpha = Math.min(
          0.9,
          (isWire ? 0.22 : 0.09) + light * (0.34 + glowBoost * 0.85)
        );
        ctx.strokeStyle = `rgba(${sr},${sg},${sb},${strokeAlpha.toFixed(2)})`;
        ctx.stroke();

        // Honeycomb center node accent
        if (curMode === "hexagons" && !isWire && i % 2 === 0 && light > 0.25) {
          ctx.fillStyle = `rgba(${sr},${sg},${sb},${(0.25 + light * 0.55).toFixed(2)})`;
          ctx.fillRect(cx - 1.5, cy - 1.5, 3, 3);
        }
      }

      // 4. Neural Synaptic Linkages (batched single path for high FPS!)
      if (curMode === "neural") {
        const maxLinkSq = 88 * 88;
        const [ar, ag, ab] = spec.altRgb;
        ctx.lineWidth = 0.65;
        ctx.strokeStyle = `rgba(${ar},${ag},${ab},0.22)`;
        ctx.beginPath();
        for (let i = 0; i < points.length; i += 2) {
          const pi = points[i];
          const end = Math.min(points.length, i + 7);
          for (let j = i + 1; j < end; j++) {
            const pj = points[j];
            const dx = pi.x - pj.x;
            const dy = pi.y - pj.y;
            if (dx * dx + dy * dy < maxLinkSq) {
              ctx.moveTo(pi.x, pi.y);
              ctx.lineTo(pj.x, pj.y);
            }
          }
        }
        ctx.stroke();
      }

      // 5. Built-in Ultra-Fast 3D Wireframe Polyhedron Rain
      if (show3DRainRef.current) {
        draw3DWireframeRain(dt, spec, isPaused);
      }
    };

    rafRef.current = requestAnimationFrame(render);

    return () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      window.removeEventListener("resize", handleResize);
      document.removeEventListener("visibilitychange", handleVisibility);
      if (interactive) {
        window.removeEventListener("pointermove", handlePointerMove);
        window.removeEventListener("pointerleave", handlePointerLeave);
        window.removeEventListener("click", handleClick);
      }
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [initGeometry, interactive]);

  return (
    <div className="fixed inset-0 pointer-events-none z-[1] overflow-hidden">
      <canvas ref={canvasRef} className="w-full h-full block" style={{ opacity: 0.94 }} />
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none bg-gradient-to-b from-black/45 via-transparent to-black/75"
      />
    </div>
  );
}
