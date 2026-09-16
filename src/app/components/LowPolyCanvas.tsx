"use client";

import { useEffect, useRef, useCallback } from "react";

export type CanvasAIMode =
  | "core"          // 2D Low-Poly Triangles with dynamic cursor light
  | "hexagons"      // Hexagonal Honeycomb mesh
  | "vortex"        // Concentric Spiral Galaxy / gravitational vortex
  | "shards"        // Crystalline sharp faceted shards
  | "neural"        // Synaptic constellation with laser linkages
  | "quantum"       // Liquid harmonic wave dynamics
  | "exploded";     // Zero-gravity kinetic scatter

export type CanvasDensity = "low" | "medium" | "high" | "ultra";

export interface CanvasEffects {
  motionSmear: boolean;
  glow: boolean;
  pixelate: boolean;
  glitch: boolean;
  pulse: boolean;
}

export interface CanvasTelemetry {
  fps: number;
  vertexCount: number;
  polygonCount: number;
  mode: CanvasAIMode;
  triangulation: string;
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
  centroid: [number, number];
}

interface Props {
  mode?: CanvasAIMode;
  density?: CanvasDensity;
  effects?: CanvasEffects;
  wireframeOnly?: boolean;
  resetSignal?: number;
  onTelemetryUpdate?: (telemetry: CanvasTelemetry) => void;
  interactive?: boolean;
}

export default function LowPolyCanvas({
  mode = "core",
  density = "medium",
  effects = {
    motionSmear: false,
    glow: false,
    pixelate: false,
    glitch: false,
    pulse: false,
  },
  wireframeOnly = false,
  resetSignal = 0,
  onTelemetryUpdate,
  interactive = true,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const currentModeRef = useRef<CanvasAIMode>(mode);
  const densityRef = useRef<CanvasDensity>(density);
  const effectsRef = useRef<CanvasEffects>(effects);
  const wireframeRef = useRef<boolean>(wireframeOnly);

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
  const animationFrameRef = useRef<number | null>(null);

  // Sync references
  useEffect(() => {
    currentModeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    densityRef.current = density;
  }, [density]);

  useEffect(() => {
    effectsRef.current = effects;
  }, [effects]);

  useEffect(() => {
    wireframeRef.current = wireframeOnly;
  }, [wireframeOnly]);

  // Geometry generator based on active mode & density
  const initGeometry = useCallback(
    (width: number, height: number) => {
      const curMode = currentModeRef.current;
      const curDensity = densityRef.current;
      const points: Point[] = [];
      const polygons: PolygonShape[] = [];

      // Density multipliers
      const densityMultipliers: Record<CanvasDensity, { stepMult: number; ringCount: number; hexMult: number }> = {
        low: { stepMult: 1.55, ringCount: 7, hexMult: 1.45 },
        medium: { stepMult: 1.0, ringCount: 10, hexMult: 1.0 },
        high: { stepMult: 0.68, ringCount: 14, hexMult: 0.72 },
        ultra: { stepMult: 0.48, ringCount: 19, hexMult: 0.52 },
      };
      const dMult = densityMultipliers[curDensity] || densityMultipliers.medium;

      if (curMode === "vortex") {
        // Spiral vortex layout
        const centerX = width / 2;
        const centerY = height / 2;
        const rings = dMult.ringCount;
        const arms = 8;
        const maxRadius = Math.hypot(width, height) * 0.68;

        // Center point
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

        for (let r = 1; r <= rings; r++) {
          const radius = (r / rings) * maxRadius;
          const pointsInRing = Math.max(8, r * 4);
          for (let a = 0; a < pointsInRing; a++) {
            const baseAngle = (a / pointsInRing) * Math.PI * 2 + (r * 0.35);
            const bx = centerX + Math.cos(baseAngle) * radius;
            const by = centerY + Math.sin(baseAngle) * radius;
            points.push({
              baseX: bx,
              baseY: by,
              x: bx,
              y: by,
              vx: 0,
              vy: 0,
              phase: Math.random() * Math.PI * 2,
              speed: 0.8 + Math.random() * 0.8,
              radius,
              angle: baseAngle,
            });
          }
        }

        // Triangulate between rings
        for (let i = 1; i < points.length - 1; i++) {
          const p1 = i;
          const p2 = i + 1;
          const p3 = Math.max(1, i - 8);
          polygons.push({
            indices: [0, p1, p2],
            colorSeed: (i % arms) / arms,
            centroid: [(points[p1].x + points[p2].x + centerX) / 3, (points[p1].y + points[p2].y + centerY) / 3],
          });
          if (p3 > 0) {
            polygons.push({
              indices: [p1, p2, p3],
              colorSeed: Math.random(),
              centroid: [(points[p1].x + points[p2].x + points[p3].x) / 3, (points[p1].y + points[p2].y + points[p3].y) / 3],
            });
          }
        }
      } else if (curMode === "hexagons") {
        // Hexagonal Honeycomb grid
        const baseHexSize = Math.max(52, Math.min(width, height) / 14);
        const hexSize = baseHexSize * dMult.hexMult;
        const hexWidth = hexSize * Math.sqrt(3);
        const hexHeight = hexSize * 1.5;
        const cols = Math.ceil(width / hexWidth) + 1;
        const rows = Math.ceil(height / hexHeight) + 1;

        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const xOffset = (r % 2 === 1) ? hexWidth / 2 : 0;
            const centerX = c * hexWidth + xOffset;
            const centerY = r * hexHeight;

            const hexPointsStartIndex = points.length;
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
                phase: (r + c + i) * 0.5,
                speed: 1.0,
              });
            }

            polygons.push({
              indices: [
                hexPointsStartIndex,
                hexPointsStartIndex + 1,
                hexPointsStartIndex + 2,
                hexPointsStartIndex + 3,
                hexPointsStartIndex + 4,
                hexPointsStartIndex + 5,
              ],
              colorSeed: Math.random(),
              centroid: [centerX, centerY],
            });
          }
        }
      } else {
        // Classic Low-Poly Triangulation (Core, Neural, Shards, Quantum, Exploded)
        const isShards = curMode === "shards";
        const baseStep = isShards ? 85 : 115;
        const stepSize = Math.max(38, baseStep * dMult.stepMult);
        const cols = Math.max(8, Math.floor(width / stepSize));
        const rows = Math.max(6, Math.floor(height / stepSize));
        const stepX = width / cols;
        const stepY = height / rows;

        for (let r = 0; r <= rows; r++) {
          for (let c = 0; c <= cols; c++) {
            const isBorder = r === 0 || r === rows || c === 0 || c === cols;
            const jitterFactor = isShards ? 0.95 : 0.7;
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
              speed: 0.8 + Math.random() * 0.9,
            });
          }
        }

        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const i1 = r * (cols + 1) + c;
            const i2 = i1 + 1;
            const i3 = (r + 1) * (cols + 1) + c;
            const i4 = i3 + 1;

            const flip = (r + c) % 2 === 0;
            if (flip) {
              polygons.push({
                indices: [i1, i2, i3],
                colorSeed: Math.random(),
                centroid: [(points[i1].baseX + points[i2].baseX + points[i3].baseX) / 3, (points[i1].baseY + points[i2].baseY + points[i3].baseY) / 3],
              });
              polygons.push({
                indices: [i2, i4, i3],
                colorSeed: Math.random(),
                centroid: [(points[i2].baseX + points[i4].baseX + points[i3].baseX) / 3, (points[i2].baseY + points[i4].baseY + points[i3].baseY) / 3],
              });
            } else {
              polygons.push({
                indices: [i1, i4, i3],
                colorSeed: Math.random(),
                centroid: [(points[i1].baseX + points[i4].baseX + points[i3].baseX) / 3, (points[i1].baseY + points[i4].baseY + points[i3].baseY) / 3],
              });
              polygons.push({
                indices: [i1, i2, i4],
                colorSeed: Math.random(),
                centroid: [(points[i1].baseX + points[i2].baseX + points[i4].baseX) / 3, (points[i1].baseY + points[i2].baseY + points[i4].baseY) / 3],
              });
            }
          }
        }
      }

      pointsRef.current = points;
      polygonsRef.current = polygons;

      if (onTelemetryUpdate) {
        onTelemetryUpdate({
          fps: 60,
          vertexCount: points.length,
          polygonCount: polygons.length,
          mode: curMode,
          triangulation:
            curMode === "hexagons"
              ? "Hexagonal Honeycomb"
              : curMode === "vortex"
              ? "Spiral Vortex Polar"
              : curMode === "shards"
              ? "Crystalline Delaunay"
              : "Delaunay Jitter 2D",
        });
      }
    },
    [onTelemetryUpdate]
  );

  // Instantly reinitialize geometry when mode, density or resetSignal changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    initGeometry(canvas.width, canvas.height);
  }, [mode, density, resetSignal, initGeometry]);

  // Main Canvas Lifecycle
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);
    initGeometry(width, height);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      initGeometry(width, height);
    };

    window.addEventListener("resize", handleResize);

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

    if (interactive) {
      window.addEventListener("pointermove", handlePointerMove);
      window.addEventListener("pointerleave", handlePointerLeave);
      window.addEventListener("click", handleClick);
    }

    // Facet color calculator
    const getShapeColor = (
      seed: number,
      lightIntensity: number,
      curMode: CanvasAIMode,
      t: number
    ) => {
      const light = Math.max(0, Math.min(1, lightIntensity));

      if (curMode === "core") {
        const baseH = 156 + seed * 26;
        const sat = Math.round(20 + light * 45);
        const lum = Math.round(7 + seed * 5 + light * 24);
        const alpha = 0.45 + light * 0.4;
        return `hsla(${baseH}, ${sat}%, ${lum}%, ${alpha})`;
      } else if (curMode === "hexagons") {
        const baseH = 38 + seed * 16;
        const sat = Math.round(30 + light * 40);
        const lum = Math.round(8 + seed * 4 + light * 26);
        const alpha = 0.4 + light * 0.45;
        return `hsla(${baseH}, ${sat}%, ${lum}%, ${alpha})`;
      } else if (curMode === "vortex") {
        const baseH = 260 + seed * 40;
        const sat = Math.round(40 + light * 45);
        const lum = Math.round(8 + seed * 6 + light * 28);
        const alpha = 0.5 + light * 0.4;
        return `hsla(${baseH}, ${sat}%, ${lum}%, ${alpha})`;
      } else if (curMode === "shards") {
        const baseH = 188 + seed * 20;
        const sat = Math.round(35 + light * 55);
        const lum = Math.round(6 + seed * 8 + light * 32);
        const alpha = 0.5 + light * 0.45;
        return `hsla(${baseH}, ${sat}%, ${lum}%, ${alpha})`;
      } else if (curMode === "neural") {
        const baseH = 215 + seed * 40;
        const sat = Math.round(30 + light * 50);
        const lum = Math.round(7 + seed * 5 + light * 25);
        const alpha = 0.4 + light * 0.45;
        return `hsla(${baseH}, ${sat}%, ${lum}%, ${alpha})`;
      } else if (curMode === "quantum") {
        const baseH = 168 + Math.sin(t * 1.5 + seed * 3) * 30;
        const sat = Math.round(25 + light * 45);
        const lum = Math.round(8 + light * 25);
        const alpha = 0.45 + light * 0.4;
        return `hsla(${baseH}, ${sat}%, ${lum}%, ${alpha})`;
      } else {
        const baseH = 160 + seed * 35;
        const lum = Math.round(9 + light * 30);
        return `hsla(${baseH}, 45%, ${lum}%, 0.45)`;
      }
    };

    let lastTime = performance.now();
    let frameCount = 0;
    let lastFpsUpdate = performance.now();

    // Render loop
    const render = (time: number) => {
      const dt = Math.min((time - lastTime) / 1000, 0.1);
      lastTime = time;
      frameCount++;

      const curMode = currentModeRef.current;
      const isWire = wireframeRef.current;
      const activeEffects = effectsRef.current;

      if (time - lastFpsUpdate >= 1000) {
        if (onTelemetryUpdate) {
          onTelemetryUpdate({
            fps: frameCount,
            vertexCount: pointsRef.current.length,
            polygonCount: polygonsRef.current.length,
            mode: curMode,
            triangulation:
              curMode === "hexagons"
                ? "Hexagonal Honeycomb"
                : curMode === "vortex"
                ? "Spiral Vortex Polar"
                : curMode === "shards"
                ? "Crystalline Delaunay"
                : "Delaunay Jitter 2D",
          });
        }
        frameCount = 0;
        lastFpsUpdate = time;
      }

      // Clear or Motion Smear Trail
      if (activeEffects.motionSmear) {
        ctx.fillStyle = "rgba(9, 9, 11, 0.22)";
        ctx.fillRect(0, 0, width, height);
      } else {
        ctx.clearRect(0, 0, width, height);
      }

      const points = pointsRef.current;
      const polygons = polygonsRef.current;
      const mouse = mouseRef.current;

      const clickElapsed = (time - mouse.clickTime) / 1000;
      const shockwaveRadius = clickElapsed < 1.6 ? clickElapsed * 650 : -1;

      // Update Points Physics
      for (let i = 0; i < points.length; i++) {
        const p = points[i];

        if (curMode === "vortex") {
          const centerX = width / 2;
          const centerY = height / 2;
          const r = p.radius ?? Math.hypot(p.baseX - centerX, p.baseY - centerY);
          const currentAngle = (p.angle ?? 0) + (time / 1000) * (0.15 / (1 + r * 0.002));
          p.angle = currentAngle;

          const targetX = centerX + Math.cos(currentAngle) * r;
          const targetY = centerY + Math.sin(currentAngle) * r;

          let mouseForceX = 0;
          let mouseForceY = 0;
          if (mouse.active) {
            const dx = p.x - mouse.x;
            const dy = p.y - mouse.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 260 && dist > 0) {
              const spinForce = (1 - dist / 260) * 30;
              mouseForceX = (-dy / dist) * spinForce - (dx / dist) * 12;
              mouseForceY = (dx / dist) * spinForce - (dy / dist) * 12;
            }
          }

          p.x += (targetX + mouseForceX - p.x) * 0.08;
          p.y += (targetY + mouseForceY - p.y) * 0.08;
          continue;
        }

        p.phase += p.speed * dt * (curMode === "quantum" ? 3.0 : 1.2);

        const amp =
          curMode === "quantum" ? 18 : curMode === "shards" ? 4 : curMode === "hexagons" ? 6 : 9;
        const targetX = p.baseX + Math.sin(p.phase) * amp;
        const targetY = p.baseY + Math.cos(p.phase * 0.8) * amp;

        let mouseForceX = 0;
        let mouseForceY = 0;
        if (mouse.active) {
          const dx = p.x - mouse.x;
          const dy = p.y - mouse.y;
          const dist = Math.hypot(dx, dy);
          const maxDist = curMode === "shards" ? 150 : 210;

          if (dist < maxDist && dist > 0) {
            const force = (1 - dist / maxDist) * 38;
            mouseForceX = (dx / dist) * force;
            mouseForceY = (dy / dist) * force;
          }
        }

        if (shockwaveRadius > 0) {
          const dx = p.x - mouse.clickX;
          const dy = p.y - mouse.clickY;
          const dist = Math.hypot(dx, dy);
          const diff = Math.abs(dist - shockwaveRadius);
          if (diff < 90) {
            const waveForce = Math.sin((diff / 90) * Math.PI) * 26;
            mouseForceX += (dx / (dist || 1)) * waveForce;
            mouseForceY += (dy / (dist || 1)) * waveForce;
          }
        }

        let explodeX = 0;
        let explodeY = 0;
        if (curMode === "exploded") {
          const angle = p.phase * 2;
          explodeX = Math.cos(angle) * 45;
          explodeY = Math.sin(angle) * 45;
        }

        const desiredX = targetX + mouseForceX + explodeX;
        const desiredY = targetY + mouseForceY + explodeY;

        const spring = 8.5;
        const damping = 0.72;
        const ax = (desiredX - p.x) * spring;
        const ay = (desiredY - p.y) * spring;

        p.vx = (p.vx + ax * dt) * damping;
        p.vy = (p.vy + ay * dt) * damping;

        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }

      // Glow Bloom setup
      if (activeEffects.glow) {
        ctx.shadowBlur = isWire ? 14 : 20;
        ctx.shadowColor =
          curMode === "hexagons"
            ? "rgba(245, 158, 11, 0.75)"
            : curMode === "vortex"
            ? "rgba(168, 85, 247, 0.8)"
            : curMode === "shards"
            ? "rgba(6, 182, 212, 0.8)"
            : "rgba(16, 185, 129, 0.75)";
      } else {
        ctx.shadowBlur = 0;
      }

      const pulseScale = activeEffects.pulse ? 1 + Math.sin(time * 0.0035) * 0.08 : 1;
      const quantize = (val: number, step = 14) => Math.round(val / step) * step;

      // Draw Polygons
      for (let i = 0; i < polygons.length; i++) {
        const poly = polygons[i];
        const idxs = poly.indices;
        if (!idxs || idxs.length < 3) continue;

        let cx = 0;
        let cy = 0;
        for (let k = 0; k < idxs.length; k++) {
          const pt = points[idxs[k]];
          if (pt) {
            cx += pt.x;
            cy += pt.y;
          }
        }
        cx /= idxs.length;
        cy /= idxs.length;

        const lightX = mouse.active ? mouse.x : width * 0.75;
        const lightY = mouse.active ? mouse.y : height * 0.25;
        const distToLight = Math.hypot(cx - lightX, cy - lightY);
        const maxLight = Math.max(width, height) * 0.85;
        const lightIntensity = Math.max(0, 1 - distToLight / maxLight);

        ctx.beginPath();
        const startPt = points[idxs[0]];
        if (!startPt) continue;

        let sx = startPt.x;
        let sy = startPt.y;
        if (activeEffects.pulse) {
          sx = cx + (sx - cx) * pulseScale;
          sy = cy + (sy - cy) * pulseScale;
        }
        if (activeEffects.pixelate) {
          sx = quantize(sx);
          sy = quantize(sy);
        }

        ctx.moveTo(sx, sy);
        for (let k = 1; k < idxs.length; k++) {
          const pt = points[idxs[k]];
          if (pt) {
            let px = pt.x;
            let py = pt.y;
            if (activeEffects.pulse) {
              px = cx + (px - cx) * pulseScale;
              py = cy + (py - cy) * pulseScale;
            }
            if (activeEffects.pixelate) {
              px = quantize(px);
              py = quantize(py);
            }
            ctx.lineTo(px, py);
          }
        }
        ctx.closePath();

        // Fill
        if (!isWire) {
          ctx.fillStyle = getShapeColor(poly.colorSeed, lightIntensity, curMode, time / 1000);
          ctx.fill();
        }

        // Stroke
        let strokeColor = "rgba(255, 255, 255, 0.05)";
        let lineWidth = 0.6;

        if (curMode === "hexagons") {
          strokeColor = `rgba(245, 158, 11, ${0.12 + lightIntensity * 0.4})`;
          lineWidth = 0.8;
        } else if (curMode === "vortex") {
          strokeColor = `rgba(168, 85, 247, ${0.12 + lightIntensity * 0.45})`;
          lineWidth = 0.7;
        } else if (curMode === "shards") {
          strokeColor = `rgba(6, 182, 212, ${0.18 + lightIntensity * 0.5})`;
          lineWidth = 0.85;
        } else if (curMode === "neural") {
          strokeColor = `rgba(59, 130, 246, ${0.15 + lightIntensity * 0.4})`;
          lineWidth = 0.7;
        } else {
          strokeColor = `rgba(16, 185, 129, ${0.08 + lightIntensity * 0.28})`;
          lineWidth = 0.55;
        }

        if (isWire) {
          lineWidth = 1.0;
        }

        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = lineWidth;
        ctx.stroke();

        // Hexagons: Central pulsating node
        if (curMode === "hexagons" && !isWire && (i % 2 === 0)) {
          ctx.beginPath();
          ctx.arc(cx, cy, 2, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(245, 158, 11, ${0.3 + lightIntensity * 0.6})`;
          ctx.fill();
        }
      }

      // Reset glow shadow
      ctx.shadowBlur = 0;

      // Cyber Glitch Slice Effect
      if (activeEffects.glitch && Math.random() < 0.28) {
        const sliceY = Math.random() * height;
        const sliceH = 15 + Math.random() * 50;
        const shiftX = (Math.random() - 0.5) * 28;
        ctx.drawImage(canvas, 0, sliceY, width, sliceH, shiftX, sliceY, width, sliceH);
      }

      // Neural Synaptic Linkages
      if (curMode === "neural") {
        ctx.lineWidth = 0.5;
        const pts = points;
        const maxLinkDist = 80;
        for (let i = 0; i < pts.length; i += 2) {
          for (let j = i + 1; j < Math.min(pts.length, i + 8); j++) {
            const dx = pts[i].x - pts[j].x;
            const dy = pts[i].y - pts[j].y;
            const dist = Math.hypot(dx, dy);
            if (dist < maxLinkDist) {
              const alpha = (1 - dist / maxLinkDist) * 0.25;
              ctx.strokeStyle = `rgba(96, 165, 250, ${alpha})`;
              ctx.beginPath();
              ctx.moveTo(pts[i].x, pts[i].y);
              ctx.lineTo(pts[j].x, pts[j].y);
              ctx.stroke();
            }
          }
        }
      }

      animationFrameRef.current = requestAnimationFrame(render);
    };

    animationFrameRef.current = requestAnimationFrame(render);

    return () => {
      window.removeEventListener("resize", handleResize);
      if (interactive) {
        window.removeEventListener("pointermove", handlePointerMove);
        window.removeEventListener("pointerleave", handlePointerLeave);
        window.removeEventListener("click", handleClick);
      }
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [initGeometry, interactive, onTelemetryUpdate]);

  return (
    <div className="fixed inset-0 pointer-events-auto z-[1] overflow-hidden">
      <canvas
        ref={canvasRef}
        className="w-full h-full block"
        style={{ opacity: 0.95 }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none bg-gradient-to-b from-black/40 via-transparent to-black/70"
      />
    </div>
  );
}
