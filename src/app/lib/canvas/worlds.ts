import {
  CanvasAIMode,
  InternalTier,
  LiveColorState,
  MATRIX_GLYPHS,
  MatrixColumn,
  Point,
  POLY_EDGES,
  POLY_FACES,
  POLY_VERTS,
  PolyKind,
  PolygonShape,
  SignalPulse,
  WaterRipple,
} from "./types";

export function buildWorldGeometry(
  curMode: CanvasAIMode,
  width: number,
  height: number,
  tier: InternalTier
): {
  points: Point[];
  polygons: PolygonShape[];
  matrixCols: MatrixColumn[];
} {
  const points: Point[] = [];
  const polygons: PolygonShape[] = [];
  let matrixCols: MatrixColumn[] = [];

  const cfg =
    tier === "eco"
      ? { stepMult: 1.55, ringCount: 6, hexMult: 1.42, maxCols: 10, maxRows: 7, neuralCount: 38, starCount: 75 }
      : { stepMult: 1.15, ringCount: 8, hexMult: 1.1, maxCols: 14, maxRows: 10, neuralCount: 60, starCount: 120 };

  if (curMode === "matrix") {
    const colStep = tier === "eco" ? 30 : 22;
    const colCount = Math.min(72, Math.max(18, Math.floor(width / colStep)));
    matrixCols = [];
    for (let i = 0; i < colCount; i++) {
      matrixCols.push({
        x: (i + 0.5) * (width / colCount),
        y: Math.random() * height,
        speed: 75 + Math.random() * 145,
        length: 7 + Math.floor(Math.random() * 11),
        seed: Math.floor(Math.random() * MATRIX_GLYPHS.length),
      });
    }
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
        radius: 0.4 + Math.random() * 0.9,
        nodeSize: 1.0 + Math.random() * 2.0,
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
          indices: [startIdx, startIdx + 1, startIdx + 2, startIdx + 3, startIdx + 4, startIdx + 5],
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

  return { points, polygons, matrixCols };
}

export function projectAndDrawPoly(
  ctx: CanvasRenderingContext2D,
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
  lineW: number,
  wireframeOnly: boolean
): void {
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

  if (fillFaces && !wireframeOnly) {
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
}

export interface WorldRenderParams {
  ctx: CanvasRenderingContext2D;
  mode: CanvasAIMode;
  tier: InternalTier;
  width: number;
  height: number;
  dt: number;
  timeSec: number;
  scrollY: number;
  dampedParallax: number;
  isPaused: boolean;
  isWire: boolean;
  doPulse: boolean;
  pulseScale: number;
  doPixel: boolean;
  auroraShift: number;
  glowBoost: number;
  lightX: number;
  lightY: number;
  sr: number;
  sg: number;
  sb: number;
  ar: number;
  ag: number;
  ab: number;
  lc: LiveColorState;
  mouse: { x: number; y: number; active: boolean; down: boolean };
  points: Point[];
  polygons: PolygonShape[];
  matrixCols: MatrixColumn[];
  pulses: SignalPulse[];
  ripples: WaterRipple[];
}

export function renderWorldLayer(p: WorldRenderParams): SignalPulse[] {
  const {
    ctx, mode, tier, width, height, dt, timeSec, scrollY, dampedParallax,
    isPaused, isWire, doPulse, pulseScale, doPixel, auroraShift, glowBoost,
    lightX, lightY, sr, sg, sb, ar, ag, ab, lc, mouse, points, polygons, matrixCols,
    ripples,
  } = p;

  let nextPulses = p.pulses;
  const maxLight = Math.max(width, height) * 0.82;
  const invMaxLight = 1 / maxLight;

  if (mode === "matrix") {
    const fontSize = tier === "eco" ? 15 : 14;
    ctx.font = `600 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.textAlign = "center";
    for (let i = 0; i < matrixCols.length; i++) {
      const col = matrixCols[i];
      if (!isPaused) {
        col.y += col.speed * (mouse.down ? 1.85 : 1) * dt;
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
        const ch = MATRIX_GLYPHS[(col.seed + k + Math.floor(timeSec * 4 + i)) % MATRIX_GLYPHS.length];
        const tailFade = 1 - k / col.length;
        ctx.fillStyle =
          k === 0
            ? `rgba(235,255,248,${(0.75 + nearMouse * 0.25).toFixed(2)})`
            : `rgba(${sr},${sg},${sb},${Math.min(0.95, tailFade * (0.38 + nearMouse * 0.45 + glowBoost * 0.25)).toFixed(2)})`;
        ctx.fillText(ch, col.x, gy);
      }
    }
    ctx.textAlign = "start";
  } else if (mode === "stars") {
    const constellationR = width < 768 ? 135 : 185;
    const constellationRSq = constellationR * constellationR;
    const litStars: { x: number; y: number }[] = [];

    for (let i = 0; i < points.length; i++) {
      const pt = points[i];
      const depth = pt.radius ?? 0.8;
      if (!isPaused) {
        pt.phase += pt.speed * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.x < 0) pt.x += width;
        if (pt.x > width) pt.x -= width;
        if (pt.y < 0) pt.y += height;
        if (pt.y > height) pt.y -= height;
      }

      const drawY = ((pt.y - scrollY * 0.22 * depth) % height + height) % height;
      const drawX = pt.x;
      const twinkle = 0.45 + 0.55 * Math.sin(pt.phase);
      const nearCursorSq = mouse.active
        ? (drawX - mouse.x) * (drawX - mouse.x) + (drawY - mouse.y) * (drawY - mouse.y)
        : 999999;

      const starR = (pt.nodeSize ?? 1.4) * (doPulse ? pulseScale : 1);
      const isLit = nearCursorSq < constellationRSq;
      ctx.fillStyle = isLit
        ? `rgba(${ar},${ag},${ab},${Math.min(1, 0.72 + twinkle * 0.28).toFixed(2)})`
        : `rgba(${sr},${sg},${sb},${(0.32 + twinkle * 0.54).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(drawX, drawY, isLit ? starR * 1.45 : starR, 0, Math.PI * 2);
      ctx.fill();

      if (isLit) {
        const distCursor = Math.sqrt(nearCursorSq);
        ctx.strokeStyle = `rgba(${sr},${sg},${sb},${((1 - distCursor / constellationR) * 0.42).toFixed(2)})`;
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(drawX, drawY);
        ctx.lineTo(mouse.x, mouse.y);
        ctx.stroke();
        litStars.push({ x: drawX, y: drawY });
      }
    }

    if (litStars.length > 1) {
      ctx.lineWidth = 0.75;
      for (let i = 0; i < litStars.length; i++) {
        const a = litStars[i];
        for (let j = i + 1; j < litStars.length; j++) {
          const b = litStars[j];
          const dSq = (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
          if (dSq < 130 * 130) {
            ctx.strokeStyle = `rgba(${ar},${ag},${ab},${((1 - Math.sqrt(dSq) / 130) * 0.34).toFixed(2)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }
    }
  } else if (mode === "neural") {
    const linkDist = width < 768 ? 145 : 190;
    const linkDistSq = linkDist * linkDist;

    if (!isPaused) {
      for (let i = 0; i < points.length; i++) {
        const pt = points[i];
        pt.phase += pt.speed * dt;
        if (mouse.active) {
          const dx = mouse.x - pt.x;
          const dy = mouse.y - pt.y;
          const dSq = dx * dx + dy * dy;
          if (dSq < 220 * 220 && dSq > 100) {
            const d = Math.sqrt(dSq);
            const dir = mouse.down ? 1 : -0.45;
            pt.vx += (dx / d) * dir * 55 * dt;
            pt.vy += (dy / d) * dir * 55 * dt;
          }
        }
        pt.vx = Math.max(-55, Math.min(55, pt.vx * 0.992));
        pt.vy = Math.max(-55, Math.min(55, pt.vy * 0.992));
        pt.x = Math.max(8, Math.min(width - 8, pt.x + pt.vx * dt));
        pt.y = Math.max(8, Math.min(height - 8, pt.y + pt.vy * dt));
        if (pt.x <= 10 || pt.x >= width - 10) pt.vx *= -1;
        if (pt.y <= 10 || pt.y >= height - 10) pt.vy *= -1;
      }
    }

    ctx.lineWidth = isWire ? 1.2 : 1.0;
    for (let i = 0; i < points.length; i++) {
      const pi = points[i];
      for (let j = i + 1; j < points.length; j++) {
        const pj = points[j];
        const dSq = (pi.x - pj.x) ** 2 + (pi.y - pj.y) ** 2;
        if (dSq < linkDistSq) {
          const ratio = 1 - Math.sqrt(dSq) / linkDist;
          const nearLight = Math.max(0, 1 - Math.hypot((pi.x + pj.x) * 0.5 - lightX, (pi.y + pj.y) * 0.5 - lightY) * invMaxLight);
          ctx.strokeStyle = `rgba(${sr},${sg},${sb},${(ratio * (0.18 + nearLight * 0.45 + glowBoost * 0.3)).toFixed(2)})`;
          ctx.beginPath();
          ctx.moveTo(pi.x, pi.y);
          ctx.lineTo(pj.x, pj.y);
          ctx.stroke();

          if (!isPaused && nextPulses.length < 18 && Math.random() < 0.0025) {
            nextPulses.push({ fromIdx: i, toIdx: j, t: 0, speed: 0.9 + Math.random() * 1.1 });
          }
        }
      }
    }

    const alivePulses: SignalPulse[] = [];
    for (let i = 0; i < nextPulses.length; i++) {
      const pulse = nextPulses[i];
      if (!isPaused) pulse.t += pulse.speed * dt;
      if (pulse.t < 1 && points[pulse.fromIdx] && points[pulse.toIdx]) {
        const a = points[pulse.fromIdx];
        const b = points[pulse.toIdx];
        ctx.fillStyle = `rgba(${ar},${ag},${ab},0.95)`;
        ctx.beginPath();
        ctx.arc(a.x + (b.x - a.x) * pulse.t, a.y + (b.y - a.y) * pulse.t, 2.8, 0, Math.PI * 2);
        ctx.fill();
        alivePulses.push(pulse);
      }
    }
    nextPulses = alivePulses;

    for (let i = 0; i < points.length; i++) {
      const pt = points[i];
      const light = Math.max(0, 1 - Math.hypot(pt.x - lightX, pt.y - lightY) * invMaxLight);
      const r = (pt.nodeSize ?? 3) * (doPulse ? pulseScale : 1) * (0.9 + light * 0.55);
      ctx.strokeStyle = `rgba(${ar},${ag},${ab},${(0.2 + light * 0.5).toFixed(2)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r + 3.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = `rgba(${sr},${sg},${sb},${(0.55 + light * 0.45).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (mode === "quantum") {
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
        const pt = points[start + c];
        if (!pt) continue;
        let waveY =
          pt.baseY +
          Math.sin(pt.baseX * freq + timeSec * speed + r * 0.8) * waveAmp +
          Math.cos(pt.baseX * freq * 0.55 - timeSec * (speed * 0.7)) * (waveAmp * 0.45);

        if (mouse.active) {
          const dSq = (pt.baseX - mouse.x) ** 2 + (waveY - mouse.y) ** 2;
          if (dSq < 250 * 250) {
            waveY += (1 - Math.sqrt(dSq) / 250) * (mouse.down ? -58 : 44);
          }
        }

        if (!isPaused) {
          pt.x = pt.baseX;
          pt.y += (waveY + pt.vy * 0.15 - pt.y) * Math.min(1, dt * 10);
          pt.vy *= 0.9;
        }

        const drawX = doPixel ? Math.round(pt.x / 14) * 14 : pt.x;
        const drawY = doPixel ? Math.round(pt.y / 14) * 14 : pt.y;
        if (c === 0) ctx.moveTo(drawX, drawY);
        else ctx.lineTo(drawX, drawY);
      }

      const hue = (lc.hueBase + depthRatio * 55 + auroraShift) % 360;
      ctx.lineWidth = isWire ? 1.4 : 1.8 + depthRatio * 1.1;
      ctx.strokeStyle = `hsla(${hue | 0}, 82%, 58%, ${Math.min(0.95, 0.34 + depthRatio * 0.48 + glowBoost * 0.2).toFixed(2)})`;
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
  } else {
    // Low-Poly Core | Honeycomb | Crystal Shards | Spiral Vortex
    if (!isPaused) {
      const maxDist = mode === "shards" ? 190 : 220;
      const maxDistSq = maxDist * maxDist;
      const vortexDistSq = 260 * 260;
      const centerX = width * 0.5;
      const centerY = height * 0.5;
      const amp = mode === "shards" ? 11 : mode === "hexagons" ? 5 : 8.5;

      for (let i = 0; i < points.length; i++) {
        const pt = points[i];

        if (mode === "vortex") {
          const r = pt.radius ?? 0;
          pt.angle = (pt.angle ?? 0) + dt * (0.34 / (1 + r * 0.0022));
          const targetX = centerX + Math.cos(pt.angle) * r;
          const targetY = centerY + Math.sin(pt.angle) * r;
          let mfx = 0, mfy = 0;
          if (mouse.active) {
            const dx = pt.x - mouse.x;
            const dy = pt.y - mouse.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < vortexDistSq && distSq > 1) {
              const dist = Math.sqrt(distSq);
              const spinForce = (1 - dist / 260) * (mouse.down ? 55 : 32);
              mfx = (-dy / dist) * spinForce - (dx / dist) * 12;
              mfy = (dx / dist) * spinForce - (dy / dist) * 12;
            }
          }
          pt.x += (targetX + mfx - pt.x) * 0.09;
          pt.y += (targetY + mfy - pt.y) * 0.09;
          continue;
        }

        pt.phase += pt.speed * dt * (mode === "shards" ? 1.45 : 1.1);
        const targetX = pt.baseX + Math.sin(pt.phase) * amp;
        const targetY = pt.baseY + Math.cos(pt.phase * 0.85) * amp;

        let mfx = 0, mfy = 0;
        if (mouse.active) {
          const dx = pt.x - mouse.x;
          const dy = pt.y - mouse.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < maxDistSq && distSq > 1) {
            const dist = Math.sqrt(distSq);
            const dir = mouse.down ? -1.4 : 1;
            const force = (1 - dist / maxDist) * 38 * dir;
            mfx = (dx / dist) * force;
            mfy = (dy / dist) * force;
          }
        }

        // #13 — Optical Water-Ripple Vertex Wave Bending (zero dark box, silky liquid feel!)
        for (let r = 0; r < ripples.length; r++) {
          const rip = ripples[r];
          const rdx = pt.x - rip.x;
          const rdy = pt.y - rip.y;
          const rDist = Math.hypot(rdx, rdy);
          const band = Math.abs(rDist - rip.radius);
          if (band < 42 && rDist > 1) {
            const wave = Math.cos((band / 42) * Math.PI * 0.5) * 18 * rip.strength;
            mfx += (rdx / rDist) * wave;
            mfy += (rdy / rDist) * wave;
          }
        }

        const ax = (targetX + mfx - pt.x) * 8.5;
        const ay = (targetY + mfy - pt.y) * 8.5 - dampedParallax * 2.0;
        pt.vx = (pt.vx + ax * dt) * 0.76;
        pt.vy = (pt.vy + ay * dt) * 0.76;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
      }
    }

    const isShards = mode === "shards";
    const isHex = mode === "hexagons";
    const isVortex = mode === "vortex";
    ctx.lineWidth = isWire ? 1.15 : isShards ? 1.15 : isHex ? 1.0 : 0.7;

    for (let i = 0; i < polygons.length; i++) {
      const poly = polygons[i];
      const idxs = poly.indices;
      const len = idxs.length;
      if (len < 3) continue;

      let cx = 0, cy = 0;
      for (let k = 0; k < len; k++) {
        cx += points[idxs[k]].x;
        cy += points[idxs[k]].y;
      }
      cx /= len;
      cy /= len;

      const dxL = cx - lightX;
      const dyL = cy - lightY;
      const light = Math.max(0, 1 - Math.sqrt(dxL * dxL + dyL * dyL) * invMaxLight);
      const facetScale = isShards ? (poly.shrink ?? 1) * (doPulse ? pulseScale : 1) : doPulse ? pulseScale : 1;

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
        const facetGlint = isShards ? Math.pow(light, 1.5) * 28 : Math.max(0, (dxL * 0.0005 - dyL * 0.0005) * 14);
        const hue = (lc.hueBase + poly.colorSeed * (isShards ? lc.hueSpread * 1.4 : lc.hueSpread) + auroraShift + 360) % 360;
        const sat = (lc.satBase + light * lc.satLightBoost + (isShards ? 14 : 0)) | 0;
        const lum = Math.min(62, Math.max(5, (6 + poly.colorSeed * 7 + light * (25 + glowBoost * 28) + facetGlint) | 0));
        const alpha = isShards ? (0.35 + light * 0.52).toFixed(2) : (0.42 + light * 0.44).toFixed(2);
        ctx.fillStyle = `hsla(${hue | 0},${sat}%,${lum}%,${alpha})`;
        ctx.fill();
      }

      const strokeAlpha = Math.min(
        0.95,
        (isWire ? 0.28 : isShards ? 0.22 : isHex ? 0.16 : 0.1) + light * (isShards ? 0.62 : 0.38 + glowBoost * 0.85)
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
      const coreGrad = ctx.createRadialGradient(width * 0.5, height * 0.5, 4, width * 0.5, height * 0.5, 150);
      coreGrad.addColorStop(0, `rgba(${ar},${ag},${ab},0.32)`);
      coreGrad.addColorStop(0.5, `rgba(${sr},${sg},${sb},0.1)`);
      coreGrad.addColorStop(1, `rgba(${sr},${sg},${sb},0)`);
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(width * 0.5, height * 0.5, 150, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return nextPulses;
}
