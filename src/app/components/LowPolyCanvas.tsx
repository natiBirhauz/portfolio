"use client";

import { useEffect, useRef, useCallback } from "react";
import { publishCanvasTelemetry } from "../lib/canvasTelemetry";
import {
  CanvasPalette,
  PALETTE_THEMES,
  applySiteAccent,
  hslToRgb,
} from "../lib/themePalettes";
import {
  ActiveArcadeGame,
  ArcadeUpdateDetail,
  BurstParticle,
  CanvasAIMode,
  CanvasEffects,
  createRainShape,
  InternalTier,
  lerp,
  lerpHue,
  LiveColorState,
  MatrixColumn,
  Point,
  PolygonShape,
  RainShape,
  RoguelikeUpgradeId,
  ShockRing,
  ShootingComet,
  SignalPulse,
  TrailSpark,
  WaterRipple,
} from "../lib/canvas/types";
import {
  buildWorldGeometry,
  projectAndDrawPoly,
  renderWorldLayer,
} from "../lib/canvas/worlds";
import type { ArcadeSession } from "../lib/canvas/arcadeEngine";

export type {
  ActiveArcadeGame,
  ArcadeUpdateDetail,
  CanvasAIMode,
  CanvasEffects,
  CanvasPalette,
  RoguelikeUpgradeId,
};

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

  const mouseRef = useRef({ x: -1000, y: -1000, active: false, down: false });
  const gyroRef = useRef({ active: false, nx: 0.5, ny: 0.35 });

  const pointsRef = useRef<Point[]>([]);
  const polygonsRef = useRef<PolygonShape[]>([]);
  const rainRef = useRef<RainShape[]>([]);
  const pulsesRef = useRef<SignalPulse[]>([]);
  const burstsRef = useRef<BurstParticle[]>([]);
  const ringsRef = useRef<ShockRing[]>([]);
  const ripplesRef = useRef<WaterRipple[]>([]);
  const cometsRef = useRef<ShootingComet[]>([]);
  const trailRef = useRef<TrailSpark[]>([]);
  const matrixRef = useRef<MatrixColumn[]>([]);
  const arcadeRef = useRef<ArcadeSession | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => { modeRef.current = mode; }, [mode]);
  useEffect(() => { paletteRef.current = palette; }, [palette]);
  useEffect(() => { dynamicColorsRef.current = dynamicColors; }, [dynamicColors]);
  useEffect(() => { effectsRef.current = effects; }, [effects]);
  useEffect(() => { wireframeRef.current = wireframeOnly; }, [wireframeOnly]);
  useEffect(() => { pausedRef.current = paused; }, [paused]);

  // Dynamically lazy-load the Arcade Engine ONLY when the user starts a game!
  useEffect(() => {
    activeGameRef.current = activeGame;
    if (activeGame === "none") {
      arcadeRef.current?.start("none");
      return;
    }

    let cancelled = false;
    (async () => {
      if (!arcadeRef.current) {
        const mod = await import("../lib/canvas/arcadeEngine");
        if (cancelled) return;
        arcadeRef.current = new mod.ArcadeSession();
      }
      if (!cancelled) {
        arcadeRef.current.start(activeGame);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [activeGame, gameRestartSignal]);

  const initRain = useCallback((width: number, height: number, tier: InternalTier) => {
    const count = tier === "eco" ? 9 : 16;
    const shapes: RainShape[] = [];
    for (let i = 0; i < count; i++) {
      shapes.push(createRainShape(width, Math.random() * height, i === 0));
    }
    rainRef.current = shapes;
  }, []);

  const initGeometry = useCallback((width: number, height: number, tier: InternalTier) => {
    pulsesRef.current = [];
    const { points, polygons, matrixCols } = buildWorldGeometry(modeRef.current, width, height, tier);
    pointsRef.current = points;
    polygonsRef.current = polygons;
    matrixRef.current = matrixCols;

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

  // Main optimized 60FPS render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);
    let resizeTimer: ReturnType<typeof setTimeout> | null = null;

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

      // #13 — Optical Water Ripple wave ring on click!
      ripplesRef.current.push({
        x: cx,
        y: cy,
        radius: 8,
        maxRadius: celebratory ? 380 : 270,
        strength: celebratory ? 1.15 : 0.85,
      });
      if (ripplesRef.current.length > 7) ripplesRef.current.shift();

      let hitRare = false;
      const rain = rainRef.current;
      for (let i = 0; i < rain.length; i++) {
        const s = rain[i];
        const dx = s.x - cx;
        const dy = s.y - cy;
        const distSq = dx * dx + dy * dy;
        const hitRadius = s.baseScale * s.z * 1.45;
        if (activeGameRef.current === "none" && s.pattern === "rare" && distSq < hitRadius * hitRadius) {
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
      const pts = pointsRef.current;
      const blastR = superBurst ? 310 : 220;
      const blastRSq = blastR * blastR;
      for (let i = 0; i < pts.length; i++) {
        const pt = pts[i];
        const dx = pt.x - cx;
        const dy = pt.y - cy;
        const distSq = dx * dx + dy * dy;
        if (distSq < blastRSq && distSq > 1) {
          const dist = Math.sqrt(distSq);
          const force = (1 - dist / blastR) * (superBurst ? 290 : 195);
          pt.vx += (dx / dist) * force;
          pt.vy += (dy / dist) * force;
        }
      }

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
      if (burstsRef.current.length > 90) burstsRef.current = burstsRef.current.slice(-90);
    };

    const arcadeCallbacks = {
      spawnBurst,
      pushRing: (ring: ShockRing) => ringsRef.current.push(ring),
      getRain: () => rainRef.current,
      getPoints: () => pointsRef.current,
      getScrollY: () => window.scrollY || 0,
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
    let lastRippleTime = 0;
    let isIdleShower = false;
    let idleFade = 0;

    const markActive = () => {
      lastActivityTime = performance.now();
      if (isIdleShower) {
        isIdleShower = false;
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      markActive();
      const prevX = mouseRef.current.x;
      const prevY = mouseRef.current.y;
      mouseRef.current.x = e.clientX;
      mouseRef.current.y = e.clientY;
      mouseRef.current.active = true;

      // #13 — Gentle optical water ripple wake when gliding across background!
      const now = performance.now();
      if (
        activeGameRef.current === "none" &&
        !pausedRef.current &&
        now - lastRippleTime > 260 &&
        Math.hypot(e.clientX - prevX, e.clientY - prevY) > 26
      ) {
        lastRippleTime = now;
        ripplesRef.current.push({
          x: e.clientX,
          y: e.clientY,
          radius: 6,
          maxRadius: 155,
          strength: 0.42,
        });
        if (ripplesRef.current.length > 7) ripplesRef.current.shift();
      }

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
        if (trailRef.current.length > 55) trailRef.current = trailRef.current.slice(-55);
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      markActive();
      if (isInteractiveControl(e.target)) return;
      mouseRef.current.x = e.clientX;
      mouseRef.current.y = e.clientY;
      mouseRef.current.active = true;

      if (activeGameRef.current !== "none") {
        arcadeRef.current?.handleClick(e.clientX, e.clientY, width, height, arcadeCallbacks);
        return;
      }

      mouseRef.current.down = true;
      holdStartTime = performance.now();
      blackHoleCharge = 0;
    };

    const handlePointerUp = () => {
      if (mouseRef.current.down && blackHoleCharge >= 0.48) {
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
      if (isInteractiveControl(e.target) || activeGameRef.current !== "none") return;
      spawnBurst(e.clientX, e.clientY, false);
    };

    const handleDblClick = (e: MouseEvent) => {
      markActive();
      if (isInteractiveControl(e.target) || activeGameRef.current !== "none") return;
      spawnBurst(e.clientX, e.clientY, true);
    };

    const handleAvatarBurst = (e: Event) => {
      const detail = (e as CustomEvent<{ x: number; y: number; celebratory?: boolean }>).detail;
      if (detail) spawnBurst(detail.x, detail.y, Boolean(detail.celebratory));
    };

    const handlePickUpgrade = (e: Event) => {
      const id = (e as CustomEvent<RoguelikeUpgradeId>).detail;
      if (id && arcadeRef.current) {
        arcadeRef.current.applyUpgrade(id, width, height, arcadeCallbacks);
      }
    };

    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null) return;
      gyroRef.current.nx = Math.min(1, Math.max(0, (e.gamma + 40) / 80));
      gyroRef.current.ny = Math.min(1, Math.max(0, (e.beta - 10) / 70));
      gyroRef.current.active = true;
    };

    const handleScrollActivity = () => markActive();
    const handleKeyActivity = () => markActive();

    window.addEventListener("resize", handleResize, { passive: true });
    window.addEventListener("scroll", handleScrollActivity, { passive: true });
    window.addEventListener("keydown", handleKeyActivity, { passive: true });
    window.addEventListener("canvas-avatar-burst", handleAvatarBurst);
    window.addEventListener("canvas-pick-upgrade", handlePickUpgrade);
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

    const render = (time: number) => {
      rafRef.current = requestAnimationFrame(render);
      if (hidden) return;

      const isPaused = pausedRef.current;
      const dt = Math.min((time - lastTime) / 1000, 0.05);
      lastTime = time;
      frameCount++;

      // 1. Telemetry & Silent Auto-Eco Performance Governor
      if (time - lastFpsUpdate >= 1000) {
        const measuredFps = isPaused ? 0 : frameCount;
        publishCanvasTelemetry({
          fps: measuredFps,
          vertexCount: pointsRef.current.length,
          polygonCount: polygonsRef.current.length || pointsRef.current.length,
          paused: isPaused,
          ecoActive: tierRef.current === "eco",
        });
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

      // 2. Smooth Liquid Color Morphing & Live Dynamic Color Flow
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

      const activeEffects = effectsRef.current;
      const mouse = mouseRef.current;
      const timeSec = time * 0.001;

      if (activeEffects.motionSmear && !isPaused && activeGameRef.current === "none") {
        ctx.fillStyle = "rgba(9, 9, 11, 0.22)";
        ctx.fillRect(0, 0, width, height);
      } else {
        ctx.clearRect(0, 0, width, height);
      }

      // Silky zero-flicker damped scroll parallax & subtle light perspective shift
      const scrollY = window.scrollY || 0;
      const docSpan = Math.max(1, document.documentElement.scrollHeight - height);
      const targetScrollRatio = Math.min(1, Math.max(0, scrollY / docSpan));
      prevSmoothScrollRatio = smoothScrollRatio;
      smoothScrollRatio += (targetScrollRatio - smoothScrollRatio) * Math.min(1, dt * 4.5);
      const dampedParallax = Math.max(
        -16,
        Math.min(16, (smoothScrollRatio - prevSmoothScrollRatio) * height * 0.42)
      );
      const scrollHueTilt = !isDynamicFlow && curPalette !== "mono" ? smoothScrollRatio * 30 : 0;

      if (mouse.down && !isPaused && activeGameRef.current === "none" && holdStartTime > 0) {
        const heldSec = (time - holdStartTime) * 0.001;
        blackHoleCharge = heldSec > 0.35 ? Math.min(1, (heldSec - 0.35) / 1.55) : 0;
      } else {
        blackHoleCharge = 0;
      }

      const orbitAngle = timeSec * 0.26 + smoothScrollRatio * Math.PI * 1.1;
      let lightX: number;
      let lightY: number;
      if (mouse.active) {
        lightX = lerp(mouse.x, width * (0.5 + Math.cos(orbitAngle) * 0.28), 0.08);
        lightY = lerp(mouse.y, height * (0.22 + smoothScrollRatio * 0.44), 0.08);
      } else if (gyroRef.current.active) {
        lightX = gyroRef.current.nx * width;
        lightY = gyroRef.current.ny * height;
      } else {
        lightX = width * (0.5 + Math.cos(orbitAngle) * 0.3);
        lightY = height * (0.2 + smoothScrollRatio * 0.45 + Math.sin(timeSec * 0.34) * 0.1);
      }

      let sr = lc.strokeRgb[0] | 0;
      let sg = lc.strokeRgb[1] | 0;
      let sb = lc.strokeRgb[2] | 0;
      let ar = lc.altRgb[0] | 0;
      let ag = lc.altRgb[1] | 0;
      let ab = lc.altRgb[2] | 0;
      if (scrollHueTilt > 0.5) {
        const shiftedPrimary = hslToRgb((lc.hueBase + scrollHueTilt) % 360, 76, 54);
        const shiftedAlt = hslToRgb((lc.hueBase + scrollHueTilt + 42) % 360, 80, 58);
        const mix = smoothScrollRatio * 0.42;
        sr = Math.round(lerp(sr, shiftedPrimary[0], mix));
        sg = Math.round(lerp(sg, shiftedPrimary[1], mix));
        sb = Math.round(lerp(sb, shiftedPrimary[2], mix));
        ar = Math.round(lerp(ar, shiftedAlt[0], mix));
        ag = Math.round(lerp(ag, shiftedAlt[1], mix));
        ab = Math.round(lerp(ab, shiftedAlt[2], mix));
      }

      if (activeEffects.glow) {
        const grad = ctx.createRadialGradient(lightX, lightY, 12, lightX, lightY, 370);
        grad.addColorStop(0, `rgba(${sr},${sg},${sb},0.26)`);
        grad.addColorStop(0.5, `rgba(${sr},${sg},${sb},0.09)`);
        grad.addColorStop(1, `rgba(${sr},${sg},${sb},0)`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }

      // Advance Optical Water Ripples (#13)
      if (ripplesRef.current.length > 0) {
        const nextRipples: WaterRipple[] = [];
        for (let i = 0; i < ripplesRef.current.length; i++) {
          const rip = ripplesRef.current[i];
          if (!isPaused) rip.radius += 260 * dt;
          if (rip.radius < rip.maxRadius) {
            const fade = (1 - rip.radius / rip.maxRadius) * rip.strength;
            ctx.strokeStyle = `rgba(${ar},${ag},${ab},${(fade * 0.24).toFixed(3)})`;
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.arc(rip.x, rip.y, rip.radius, 0, Math.PI * 2);
            ctx.stroke();
            if (rip.radius > 16) {
              ctx.strokeStyle = `rgba(${sr},${sg},${sb},${(fade * 0.14).toFixed(3)})`;
              ctx.lineWidth = 0.8;
              ctx.beginPath();
              ctx.arc(rip.x, rip.y, rip.radius - 14, 0, Math.PI * 2);
              ctx.stroke();
            }
            nextRipples.push(rip);
          }
        }
        ripplesRef.current = nextRipples;
      }

      // LAYER 1: 8 VISUAL WORLDS
      const pulseScale = activeEffects.pulse ? 1 + Math.sin(time * 0.0035) * 0.09 : 1;
      const auroraShift =
        (!isDynamicFlow && curPalette === "aurora" ? Math.sin(timeSec * 0.45) * 45 : 0) +
        scrollHueTilt;

      pulsesRef.current = renderWorldLayer({
        ctx,
        mode: modeRef.current,
        tier: tierRef.current,
        width,
        height,
        dt,
        timeSec,
        scrollY,
        dampedParallax,
        isPaused,
        isWire: wireframeRef.current,
        doPulse: activeEffects.pulse,
        pulseScale,
        doPixel: activeEffects.pixelate,
        auroraShift,
        glowBoost: activeEffects.glow ? 0.25 : 0,
        lightX,
        lightY,
        sr,
        sg,
        sb,
        ar,
        ag,
        ab,
        lc,
        mouse,
        points: pointsRef.current,
        polygons: polygonsRef.current,
        matrixCols: matrixRef.current,
        pulses: pulsesRef.current,
        ripples: ripplesRef.current,
      });

      // LAYER 2: MIXED & RARE 3D FALLING POLYHEDRA
      const shapes = rainRef.current;
      for (let i = 0; i < shapes.length; i++) {
        const s = shapes[i];
        if (!isPaused) {
          if (mouse.down && activeGameRef.current === "none") {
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
          s.x += s.vx * dt;
          s.y += s.vy * dt - dampedParallax * s.z * 0.4;
          s.rx += s.vrx * dt;
          s.ry += s.vry * dt;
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
          const [rr, rg, rb] = hslToRgb(s.rareHue, 92, 64);
          const [ir, ig, ib] = hslToRgb((s.rareHue + 120) % 360, 94, 70);
          ctx.strokeStyle = `rgba(${rr},${rg},${rb},0.35)`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(s.x, s.y, scale * 1.12, 0, Math.PI * 2);
          ctx.stroke();
          projectAndDrawPoly(ctx, s.x, s.y, s.rx, s.ry, s.rz, scale, 3, rr, rg, rb, true, false, 0.96, 1.75, wireframeRef.current);
          projectAndDrawPoly(ctx, s.x, s.y, -s.rx * 1.6, -s.ry * 1.6, s.rz, scale * 0.48, 1, ir, ig, ib, true, false, 0.92, 1.25, wireframeRef.current);
        } else if (s.pattern === "nested") {
          const cr = s.tintAlt ? ar : sr;
          const cg = s.tintAlt ? ag : sg;
          const cb = s.tintAlt ? ab : sb;
          projectAndDrawPoly(ctx, s.x, s.y, s.rx, s.ry, s.rz, scale, 2, cr, cg, cb, false, false, edgeAlpha * 0.85, lineW, wireframeRef.current);
          projectAndDrawPoly(ctx, s.x, s.y, -s.rx * 1.5, s.ry * 1.5, -s.rz, scale * 0.48, 1, ar, ag, ab, true, false, Math.min(0.95, edgeAlpha + 0.15), 1.15, wireframeRef.current);
        } else {
          const cr = s.tintAlt ? ar : sr;
          const cg = s.tintAlt ? ag : sg;
          const cb = s.tintAlt ? ab : sb;
          projectAndDrawPoly(ctx, s.x, s.y, s.rx, s.ry, s.rz, scale, s.kind, cr, cg, cb, s.pattern === "filled", s.pattern === "dashed", edgeAlpha, lineW, wireframeRef.current);
        }
      }

      // LAYER 2.3: BLACK HOLE ACCRETION DISK ON LONG PRESS
      if (blackHoleCharge > 0.02 && activeGameRef.current === "none") {
        const bx = mouse.x;
        const by = mouse.y;
        const diskR = 24 + blackHoleCharge * 46;
        for (let i = 0; i < shapes.length; i++) {
          const s = shapes[i];
          const dx = bx - s.x;
          const dy = by - s.y;
          const dSq = dx * dx + dy * dy;
          if (dSq < 420 * 420 && dSq > 160) {
            const d = Math.sqrt(dSq);
            const pull = (1 - d / 420) * (240 + blackHoleCharge * 320) * dt;
            s.vx += (dx / d) * pull - (dy / d) * pull * 0.7;
            s.vy += (dy / d) * pull + (dx / d) * pull * 0.7;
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

        ctx.fillStyle = "#040407";
        ctx.beginPath();
        ctx.arc(bx, by, diskR * 0.54, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `rgba(255,255,255,${(0.6 * blackHoleCharge).toFixed(2)})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // LAYER 2.5: AMBIENT SHOOTING COMETS + IDLE MIDNIGHT METEOR SHOWER (strictly behind page!)
      if (!isPaused && activeGameRef.current === "none") {
        if (time - lastActivityTime > 18000 && !isIdleShower) {
          isIdleShower = true;
          nextCometTime = time;
        }
      }
      const targetIdleFade = isIdleShower && activeGameRef.current === "none" ? 1 : 0;
      idleFade = lerp(idleFade, targetIdleFade, Math.min(1, dt * (targetIdleFade > 0 ? 1.4 : 4.5)));

      if (idleFade > 0.01) {
        const skyGrad = ctx.createRadialGradient(width * 0.5, height * 0.35, width * 0.08, width * 0.5, height * 0.5, Math.max(width, height) * 0.85);
        skyGrad.addColorStop(0, `rgba(6, 10, 26, ${(0.55 * idleFade).toFixed(3)})`);
        skyGrad.addColorStop(0.6, `rgba(4, 6, 16, ${(0.76 * idleFade).toFixed(3)})`);
        skyGrad.addColorStop(1, `rgba(2, 3, 9, ${(0.88 * idleFade).toFixed(3)})`);
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, width, height);

        for (let s = 0; s < 36; s++) {
          const sx = ((s * 197.3 + 41) % 1000) * 0.001 * width;
          const sy = ((s * 313.7 + 83) % 1000) * 0.001 * height * 0.84;
          const tw = (0.28 + 0.72 * Math.abs(Math.sin(timeSec * (1.2 + (s % 4) * 0.4) + s))) * idleFade;
          ctx.fillStyle = `rgba(226, 238, 255, ${(tw * 0.78).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, s % 5 === 0 ? 1.6 : 1.0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!isPaused && activeGameRef.current === "none") {
        const maxComets = isIdleShower ? 7 : 1;
        if (cometsRef.current.length < maxComets && time >= nextCometTime) {
          const fromLeft = isIdleShower ? Math.random() < 0.85 : Math.random() < 0.5;
          cometsRef.current.push({
            x: isIdleShower
              ? fromLeft ? Math.random() * width * 0.65 - 60 : width * (0.35 + Math.random() * 0.65) + 60
              : fromLeft ? -40 : width + 40,
            y: isIdleShower ? -20 + Math.random() * height * 0.36 : height * (0.08 + Math.random() * 0.35),
            vx: (fromLeft ? 1 : -1) * (540 + Math.random() * 340),
            vy: (isIdleShower ? 210 : 130) + Math.random() * 170,
            life: 0,
            maxLife: isIdleShower ? 1.05 + Math.random() * 0.45 : 1.4,
            hue: (lc.hueBase + (isIdleShower ? (Math.random() - 0.5) * 110 : 40) + 360) % 360,
          });
          nextCometTime = isIdleShower ? time + 380 + Math.random() * 540 : time + 16000 + Math.random() * 14000;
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
            const glowGrad = ctx.createLinearGradient(c.x, c.y, tailX, tailY);
            glowGrad.addColorStop(0, `hsla(${c.hue | 0}, 95%, 78%, ${(alpha * 0.72).toFixed(2)})`);
            glowGrad.addColorStop(0.45, `hsla(${c.hue | 0}, 90%, 58%, ${(alpha * 0.34).toFixed(2)})`);
            glowGrad.addColorStop(1, "rgba(0,0,0,0)");
            ctx.strokeStyle = glowGrad;
            ctx.lineWidth = isIdleShower ? 5.5 : 3.2;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(c.x, c.y);
            ctx.lineTo(tailX, tailY);
            ctx.stroke();

            const coreGrad = ctx.createLinearGradient(c.x, c.y, tailX, tailY);
            coreGrad.addColorStop(0, `rgba(255,255,255,${alpha.toFixed(2)})`);
            coreGrad.addColorStop(1, "rgba(255,255,255,0)");
            ctx.strokeStyle = coreGrad;
            ctx.lineWidth = isIdleShower ? 2.2 : 1.5;
            ctx.beginPath();
            ctx.moveTo(c.x, c.y);
            ctx.lineTo(tailX, tailY);
            ctx.stroke();
            ctx.lineCap = "butt";

            ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(c.x, c.y, isIdleShower ? 3.4 : 2.5, 0, Math.PI * 2);
            ctx.fill();
            nextComets.push(c);
          }
        }
        cometsRef.current = nextComets;
      }

      // LAYER 2.8: LAZY-LOADED FULL-SCREEN ARCADE ENGINE
      if (activeGameRef.current !== "none" && arcadeRef.current) {
        arcadeRef.current.updateAndRender(
          ctx, width, height, dt, timeSec, sr, sg, sb, ar, ag, ab, mouse, arcadeCallbacks
        );
      }

      // LAYER 3: CURSOR SPARKLE TRAIL, SHOCKWAVE RINGS & PRISM BURST SHARDS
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
            ctx.strokeStyle = `hsla(${((lc.hueBase + ring.hueShift) % 360) | 0}, 86%, 62%, ${ring.alpha.toFixed(2)})`;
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
      window.removeEventListener("canvas-pick-upgrade", handlePickUpgrade);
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

  const isInteractiveGame = activeGame !== "none";

  // CRITICAL LAYERING FIX: z-0 in normal mode so background NEVER paints over Nati's photo or cards!
  return (
    <div
      className={`fixed inset-0 overflow-hidden transition-colors duration-300 ${
        isInteractiveGame
          ? "pointer-events-auto z-[55] bg-[#04060d] cursor-crosshair"
          : "pointer-events-none z-0"
      }`}
    >
      <canvas ref={canvasRef} className="w-full h-full block" />
      {!isInteractiveGame && (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none bg-gradient-to-b from-black/30 via-transparent to-black/62"
        />
      )}
    </div>
  );
}
