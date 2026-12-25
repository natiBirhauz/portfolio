import {
  ActiveArcadeGame,
  ArcadeUpdateDetail,
  createRainShape,
  Point,
  RainShape,
  ROGUELIKE_UPGRADES,
  RoguelikeUpgrade,
  RoguelikeUpgradeId,
  ShockRing,
} from "./types";
import { projectAndDrawPoly } from "./worlds";

interface DefenderEnemy {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  hp: number;
  maxHp: number;
  rot: number;
  vrot: number;
  sides: number;
  gold: boolean;
}

interface BossEntity {
  x: number;
  y: number;
  vx: number;
  hp: number;
  maxHp: number;
  rot: number;
  scale: number;
}

interface LaserBeam {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
  maxLife: number;
  width: number;
  color: string;
}

interface LightningArc {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
  maxLife: number;
}

interface FloatText {
  x: number;
  y: number;
  text: string;
  life: number;
  maxLife: number;
  color: string;
}

interface StarChainLink {
  ax: number;
  ay: number;
  bx: number;
  by: number;
  pulse: number;
  alpha: number;
}

interface StarNovaPoly {
  pts: Array<{ x: number; y: number }>;
  life: number;
  maxLife: number;
}

interface GoldenStar {
  x: number;
  y: number;
  life: number;
  maxLife: number;
}

interface NeuralNode {
  nx: number;
  ny: number;
  flash: number;
  errFlash: number;
}

const NEURAL_LAYOUT: Array<{ nx: number; ny: number }> = [
  { nx: 0.24, ny: 0.25 },
  { nx: 0.5, ny: 0.2 },
  { nx: 0.76, ny: 0.25 },
  { nx: 0.18, ny: 0.52 },
  { nx: 0.5, ny: 0.5 },
  { nx: 0.82, ny: 0.52 },
  { nx: 0.26, ny: 0.78 },
  { nx: 0.5, ny: 0.82 },
  { nx: 0.74, ny: 0.78 },
];

export interface ArcadeRuntimeCallbacks {
  spawnBurst: (x: number, y: number, celebratory: boolean) => void;
  pushRing: (ring: ShockRing) => void;
  getRain: () => RainShape[];
  getPoints: () => Point[];
  getScrollY: () => number;
}

export class ArcadeSession {
  game: ActiveArcadeGame = "none";
  score = 0;
  best = 0;
  wave = 1;
  waveTimer = 12;
  shields = 3;
  maxShields = 3;
  combo = 0;
  bestCombo = 0;
  finished = false;
  damageFlash = 0;

  // Roguelike Defender state
  enemies: DefenderEnemy[] = [];
  boss: BossEntity | null = null;
  lasers: LaserBeam[] = [];
  arcs: LightningArc[] = [];
  floats: FloatText[] = [];
  spawnAccum = 0;
  droneAngle = 0;
  droneTimer = 0;
  upgrades: RoguelikeUpgradeId[] = [];
  draftChoices: RoguelikeUpgrade[] | null = null;

  // Star Combo Chainer state
  starLinks: StarChainLink[] = [];
  starNovas: StarNovaPoly[] = [];
  chainHistory: Array<{ idx: number; x: number; y: number }> = [];
  chainTimer = 0;
  chainMaxTime = 3.6;
  goldenStar: GoldenStar | null = null;
  goldenCooldown = 4.5;

  // Neural Path state
  neuralNodes: NeuralNode[] = NEURAL_LAYOUT.map((p) => ({ ...p, flash: 0, errFlash: 0 }));
  neuralSeq: number[] = [];
  neuralLevel = 1;
  neuralPhase: "watch" | "recall" | "success" | "fail" = "watch";
  neuralWatchIdx = 0;
  neuralWatchTimer = 0.65;
  neuralRecallIdx = 0;
  neuralRecallStart = 0;

  private getStorageKey(game: ActiveArcadeGame): string {
    if (game === "defender") return "nati_roguelike_defender_best";
    if (game === "stars") return "nati_star_combo_best";
    if (game === "neural") return "nati_neural_path_best";
    return "";
  }

  private loadBest(game: ActiveArcadeGame): number {
    try {
      const k = this.getStorageKey(game);
      return k ? parseInt(window.localStorage.getItem(k) || "0", 10) || 0 : 0;
    } catch {
      return 0;
    }
  }

  private saveBest(): void {
    if (this.score > this.best) {
      this.best = this.score;
      try {
        const k = this.getStorageKey(this.game);
        if (k) window.localStorage.setItem(k, String(this.best));
      } catch {
        // ignore
      }
    }
  }

  start(game: ActiveArcadeGame): void {
    this.game = game;
    this.score = 0;
    this.best = this.loadBest(game);
    this.wave = 1;
    this.waveTimer = 12;
    this.shields = 3;
    this.maxShields = 3;
    this.combo = 0;
    this.bestCombo = 0;
    this.finished = false;
    this.damageFlash = 0;

    this.enemies = [];
    this.boss = null;
    this.lasers = [];
    this.arcs = [];
    this.floats = [];
    this.spawnAccum = 0;
    this.droneAngle = 0;
    this.droneTimer = 0;
    this.upgrades = [];
    this.draftChoices = null;

    this.starLinks = [];
    this.starNovas = [];
    this.chainHistory = [];
    this.chainTimer = 0;
    this.goldenStar = null;
    this.goldenCooldown = 3.5;

    this.neuralNodes = NEURAL_LAYOUT.map((p) => ({ ...p, flash: 0, errFlash: 0 }));
    this.neuralLevel = 1;
    if (game === "neural") {
      this.beginNeuralLevel(1);
    }

    this.emitUpdate();
  }

  private beginNeuralLevel(level: number): void {
    this.neuralLevel = level;
    this.neuralPhase = "watch";
    const len = Math.min(9, level + 2);
    const seq: number[] = [];
    for (let i = 0; i < len; i++) {
      let next = Math.floor(Math.random() * this.neuralNodes.length);
      if (seq.length > 0 && next === seq[seq.length - 1]) {
        next = (next + 1 + Math.floor(Math.random() * 7)) % this.neuralNodes.length;
      }
      seq.push(next);
    }
    this.neuralSeq = seq;
    this.neuralWatchIdx = 0;
    this.neuralWatchTimer = 0.55;
    this.neuralRecallIdx = 0;
  }

  private countUpgrade(id: RoguelikeUpgradeId): number {
    return this.upgrades.filter((u) => u === id).length;
  }

  applyUpgrade(id: RoguelikeUpgradeId, width: number, height: number, cb: ArcadeRuntimeCallbacks): void {
    if (this.game !== "defender" || !this.draftChoices) return;
    this.upgrades.push(id);
    this.draftChoices = null;

    if (id === "shield") {
      this.maxShields = Math.min(5, this.maxShields + 1);
      this.shields = Math.min(this.maxShields, this.shields + 1);
      // Instant celebratory EMP clear
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        cb.spawnBurst(this.enemies[i].x, this.enemies[i].y, true);
      }
      this.enemies = [];
      cb.pushRing({ x: width * 0.5, y: height * 0.5, radius: 20, maxRadius: 600, alpha: 0.9, hueShift: 45 });
    }

    // Advance to next wave (every 3rd wave spawns a GIANT 3D BOSS!)
    this.wave += 1;
    this.waveTimer = this.wave % 3 === 0 ? 99 : 13;
    if (this.wave % 3 === 0) {
      const bossHp = 14 + this.wave * 5;
      this.boss = {
        x: width * 0.5,
        y: Math.min(200, height * 0.28),
        vx: 115 + this.wave * 10,
        hp: bossHp,
        maxHp: bossHp,
        rot: 0,
        scale: Math.min(72, Math.max(48, width * 0.06)),
      };
      this.floats.push({
        x: width * 0.5,
        y: height * 0.42,
        text: `BOSS WAVE ${this.wave}`,
        life: 0,
        maxLife: 1.4,
        color: "#f87171",
      });
    }

    this.emitUpdate();
  }

  private openDraft(): void {
    const pool = [...ROGUELIKE_UPGRADES];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    this.draftChoices = pool.slice(0, 3);
    this.emitUpdate();
  }

  private getNeuralPos(idx: number, width: number, height: number) {
    const n = this.neuralNodes[idx];
    const boxW = Math.min(620, width * 0.86);
    const boxH = Math.min(440, height * 0.62);
    const left = (width - boxW) * 0.5;
    const top = Math.max(105, (height - boxH) * 0.52);
    return { x: left + n.nx * boxW, y: top + n.ny * boxH };
  }

  private getBgStarPos(pt: Point, height: number, scrollY: number) {
    return {
      x: pt.x,
      y: ((pt.y - scrollY * 0.22 * (pt.radius ?? 0.8)) % height + height) % height,
    };
  }

  private scoreDefenderHit(x: number, y: number, basePts: number, gold: boolean, customLabel?: string) {
    const swarmMult = 1 + this.countUpgrade("swarm");
    const critChance = Math.min(0.8, this.countUpgrade("crit") * 0.4);
    const isCrit = Math.random() < critChance;
    this.combo += 1;
    if (this.combo > this.bestCombo) this.bestCombo = this.combo;
    const comboMult = Math.min(5, 1 + Math.floor(this.combo / 4));
    const pts = Math.round(basePts * swarmMult * comboMult * (isCrit ? 3 : 1));
    this.score += pts;
    this.saveBest();
    this.floats.push({
      x,
      y,
      text: customLabel || (isCrit ? `CRIT +${pts}!` : `+${pts}`),
      life: 0,
      maxLife: 0.78,
      color: isCrit ? "#fde047" : gold ? "#fbbf24" : "#ffffff",
    });
  }

  private fireSingleRay(
    originX: number,
    originY: number,
    targetX: number,
    targetY: number,
    width: number,
    cb: ArcadeRuntimeCallbacks,
    isDrone = false
  ): boolean {
    const megaLv = this.countUpgrade("mega");
    const chainLv = this.countUpgrade("chain");
    const critLv = this.countUpgrade("crit");
    const blastBonus = 1 + megaLv * 0.55;
    const dmg = 1 + megaLv + (Math.random() < Math.min(0.8, critLv * 0.4) ? 2 : 0);

    let hitAny = false;
    let hitX = targetX;
    let hitY = targetY;

    // 1. Check Giant 3D Boss!
    if (this.boss) {
      const b = this.boss;
      const hitR = b.scale * 1.15 * blastBonus;
      if (Math.hypot(b.x - targetX, b.y - targetY) <= hitR) {
        hitAny = true;
        hitX = b.x;
        hitY = b.y;
        b.hp -= dmg;
        cb.spawnBurst(b.x + (Math.random() - 0.5) * 30, b.y + (Math.random() - 0.5) * 30, false);
        this.floats.push({ x: b.x, y: b.y - 35, text: `-${dmg}`, life: 0, maxLife: 0.55, color: "#fca5a5" });
        if (b.hp <= 0) {
          const bx = b.x;
          const by = b.y;
          this.boss = null;
          this.scoreDefenderHit(bx, by, 350, true, `🏆 BOSS +350!`);
          for (let r = 0; r < 3; r++) {
            cb.pushRing({ x: bx, y: by, radius: 22 + r * 28, maxRadius: 560, alpha: 0.95, hueShift: r * 60 });
          }
          cb.spawnBurst(bx, by, true);
          cb.spawnBurst(bx + 25, by - 15, true);
          this.openDraft();
        }
      }
    }

    // 2. Check ALL falling 3D Polyhedra (Rare crystal = EMP!)
    if (!hitAny) {
      const rain = cb.getRain();
      for (let i = 0; i < rain.length; i++) {
        const s = rain[i];
        const hitR = Math.max(26, s.baseScale * s.z * 1.12) * blastBonus;
        if (Math.hypot(s.x - targetX, s.y - targetY) <= hitR) {
          hitAny = true;
          hitX = s.x;
          hitY = s.y;
          const wasRare = s.pattern === "rare";
          const wasNested = s.pattern === "nested";
          const hasOtherRare = rain.some((r, idx) => idx !== i && r.pattern === "rare");
          rain[i] = createRainShape(width, -90, wasRare && !hasOtherRare);

          if (wasRare) {
            let empBonus = 80;
            for (let k = this.enemies.length - 1; k >= 0; k--) {
              const ek = this.enemies[k];
              if (Math.hypot(ek.x - hitX, ek.y - hitY) < 440) {
                empBonus += ek.gold ? 35 : 15;
                cb.spawnBurst(ek.x, ek.y, true);
                this.enemies.splice(k, 1);
              }
            }
            for (let r = 0; r < 3; r++) {
              cb.pushRing({ x: hitX, y: hitY, radius: 16 + r * 24, maxRadius: 480 + r * 70, alpha: 0.9, hueShift: r * 70 });
            }
            this.scoreDefenderHit(hitX, hitY, empBonus, true, `⚡ EMP +${empBonus}!`);
            cb.spawnBurst(hitX, hitY, true);
          } else {
            this.scoreDefenderHit(hitX, hitY, wasNested ? 25 : 15, wasNested);
            cb.spawnBurst(hitX, hitY, wasNested);
          }
          break;
        }
      }
    }

    // 3. Check dedicated Arcade Enemies
    if (!hitAny) {
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        const hitR = (e.r + 22) * blastBonus;
        if (Math.hypot(e.x - targetX, e.y - targetY) <= hitR) {
          hitAny = true;
          hitX = e.x;
          hitY = e.y;
          e.hp -= dmg;
          if (e.hp <= 0) {
            this.scoreDefenderHit(e.x, e.y, e.gold ? 30 : 12, e.gold);
            cb.spawnBurst(e.x, e.y, e.gold);
            this.enemies.splice(i, 1);
          } else {
            cb.spawnBurst(e.x, e.y, false);
          }
          break;
        }
      }
    }

    // Chain Lightning upgrade: arc from hit point to nearby enemies!
    if (hitAny && chainLv > 0 && this.enemies.length > 0) {
      const maxJumps = Math.min(4, chainLv * 2);
      let jumped = 0;
      for (let i = this.enemies.length - 1; i >= 0 && jumped < maxJumps; i--) {
        const other = this.enemies[i];
        if (Math.hypot(other.x - hitX, other.y - hitY) < 260) {
          this.arcs.push({ x1: hitX, y1: hitY, x2: other.x, y2: other.y, life: 0, maxLife: 0.24 });
          this.scoreDefenderHit(other.x, other.y, 14, false, "⚡");
          cb.spawnBurst(other.x, other.y, false);
          this.enemies.splice(i, 1);
          jumped++;
        }
      }
    }

    this.lasers.push({
      x1: originX,
      y1: originY,
      x2: hitAny ? hitX : targetX,
      y2: hitAny ? hitY : targetY,
      life: 0,
      maxLife: 0.17,
      width: isDrone ? 2.2 : 2.6 + megaLv * 2.2,
      color: isDrone ? "#38bdf8" : megaLv > 0 ? "#fde047" : "#ffffff",
    });

    return hitAny;
  }

  handleClick(cx: number, cy: number, width: number, height: number, cb: ArcadeRuntimeCallbacks): void {
    if (this.finished || this.draftChoices) return;

    if (this.game === "defender") {
      const turretX = width * 0.5;
      const turretY = height - 26;
      const spreadLv = this.countUpgrade("spread");
      const totalRays = Math.min(5, 1 + spreadLv * 2);
      const baseAngle = Math.atan2(cy - turretY, cx - turretX);
      const dist = Math.hypot(cx - turretX, cy - turretY);

      let anyHit = false;
      for (let r = 0; r < totalRays; r++) {
        const offset = (r - (totalRays - 1) / 2) * 0.14;
        const tx = turretX + Math.cos(baseAngle + offset) * dist;
        const ty = turretY + Math.sin(baseAngle + offset) * dist;
        if (this.fireSingleRay(turretX, turretY, tx, ty, width, cb)) {
          anyHit = true;
        }
      }
      if (!anyHit) this.combo = 0;
      this.emitUpdate();
    } else if (this.game === "stars") {
      // 1. Check Golden Supernova Star!
      if (this.goldenStar && Math.hypot(this.goldenStar.x - cx, this.goldenStar.y - cy) <= 44) {
        const gx = this.goldenStar.x;
        const gy = this.goldenStar.y;
        this.goldenStar = null;
        this.combo += 2;
        if (this.combo > this.bestCombo) this.bestCombo = this.combo;
        this.chainTimer = this.chainMaxTime + 2.0;
        const pts = 60 * Math.max(1, this.combo);
        this.score += pts;
        this.saveBest();
        this.floats.push({ x: gx, y: gy, text: `★ +${pts}`, life: 0, maxLife: 0.9, color: "#fde047" });
        cb.spawnBurst(gx, gy, true);
        if (this.chainHistory.length > 0) {
          const prev = this.chainHistory[this.chainHistory.length - 1];
          this.starLinks.push({ ax: prev.x, ay: prev.y, bx: gx, by: gy, pulse: 0, alpha: 1 });
        }
        this.chainHistory.push({ idx: -1, x: gx, y: gy });
        this.emitUpdate();
        return;
      }

      // 2. Find nearest star in the sky!
      const pts = cb.getPoints();
      const scrollY = cb.getScrollY();
      let closestIdx = -1;
      let bestDistSq = 48 * 48;
      for (let i = 0; i < pts.length; i++) {
        const pos = this.getBgStarPos(pts[i], height, scrollY);
        const dSq = (pos.x - cx) ** 2 + (pos.y - cy) ** 2;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          closestIdx = i;
        }
      }

      if (closestIdx < 0) return;
      const hitPos = this.getBgStarPos(pts[closestIdx], height, scrollY);

      // Check if closing a Constellation Loop (clicking an earlier star in current chain of >= 3!)
      const loopIdx = this.chainHistory.findIndex((h) => h.idx === closestIdx);
      if (loopIdx !== -1 && this.chainHistory.length - loopIdx >= 3) {
        const loopNodes = this.chainHistory.slice(loopIdx);
        const last = this.chainHistory[this.chainHistory.length - 1];
        this.starLinks.push({ ax: last.x, ay: last.y, bx: hitPos.x, by: hitPos.y, pulse: 0, alpha: 1 });
        this.starNovas.push({
          pts: loopNodes.map((n) => ({ x: n.x, y: n.y })),
          life: 0,
          maxLife: 1.6,
        });
        this.combo += 3;
        if (this.combo > this.bestCombo) this.bestCombo = this.combo;
        const novaPts = 150 + loopNodes.length * 35;
        this.score += novaPts;
        this.saveBest();
        this.chainTimer = this.chainMaxTime;
        this.chainHistory = [{ idx: closestIdx, x: hitPos.x, y: hitPos.y }];
        this.floats.push({ x: hitPos.x, y: hitPos.y - 14, text: `✦ NOVA +${novaPts}!`, life: 0, maxLife: 1.1, color: "#fde047" });
        cb.spawnBurst(hitPos.x, hitPos.y, true);
        this.emitUpdate();
        return;
      }

      // Prevent double-clicking exact same star
      const lastNode = this.chainHistory[this.chainHistory.length - 1];
      if (lastNode && lastNode.idx === closestIdx) return;

      if (lastNode) {
        const dist = Math.hypot(hitPos.x - lastNode.x, hitPos.y - lastNode.y);
        const distBonus = Math.min(45, Math.round(dist * 0.08));
        this.combo += 1;
        if (this.combo > this.bestCombo) this.bestCombo = this.combo;
        const ptsGain = (15 + distBonus) * Math.min(8, this.combo);
        this.score += ptsGain;
        this.saveBest();
        this.starLinks.push({ ax: lastNode.x, ay: lastNode.y, bx: hitPos.x, by: hitPos.y, pulse: 0, alpha: 1 });
        if (this.starLinks.length > 48) this.starLinks.shift();
        this.floats.push({
          x: hitPos.x,
          y: hitPos.y - 12,
          text: `+${ptsGain} x${this.combo}`,
          life: 0,
          maxLife: 0.78,
          color: this.combo >= 5 ? "#fde047" : "#ffffff",
        });
        cb.spawnBurst(hitPos.x, hitPos.y, this.combo % 5 === 0);
      } else {
        this.combo = 1;
        cb.pushRing({ x: hitPos.x, y: hitPos.y, radius: 6, maxRadius: 65, alpha: 0.8, hueShift: 25 });
      }

      this.chainHistory.push({ idx: closestIdx, x: hitPos.x, y: hitPos.y });
      if (this.chainHistory.length > 16) this.chainHistory.shift();
      this.chainTimer = this.chainMaxTime;
      this.emitUpdate();
    } else if (this.game === "neural") {
      if (this.neuralPhase !== "recall") return;
      let tapped = -1;
      for (let i = 0; i < this.neuralNodes.length; i++) {
        const pos = this.getNeuralPos(i, width, height);
        if (Math.hypot(pos.x - cx, pos.y - cy) <= 46) {
          tapped = i;
          break;
        }
      }
      if (tapped < 0) return;

      const pos = this.getNeuralPos(tapped, width, height);
      const expected = this.neuralSeq[this.neuralRecallIdx];
      if (tapped === expected) {
        this.neuralNodes[tapped].flash = 1;
        cb.spawnBurst(pos.x, pos.y, false);
        this.neuralRecallIdx += 1;
        if (this.neuralRecallIdx >= this.neuralSeq.length) {
          const speedSec = (performance.now() - this.neuralRecallStart) * 0.001;
          const speedBonus = Math.max(10, Math.round(60 - speedSec * 10));
          const levelPts = this.neuralLevel * 50 + speedBonus;
          this.score += levelPts;
          this.combo += 1;
          if (this.combo > this.bestCombo) this.bestCombo = this.combo;
          this.saveBest();
          this.neuralPhase = "success";
          this.neuralWatchTimer = 0.85;
          this.floats.push({ x: width * 0.5, y: height * 0.5, text: `+${levelPts}`, life: 0, maxLife: 0.9, color: "#6ee7b7" });
          cb.spawnBurst(width * 0.5, height * 0.45, true);
        }
        this.emitUpdate();
      } else {
        this.neuralNodes[tapped].errFlash = 1;
        this.neuralPhase = "fail";
        this.finished = true;
        this.damageFlash = 0.7;
        this.emitUpdate();
      }
    }
  }

  updateAndRender(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    dt: number,
    timeSec: number,
    sr: number,
    sg: number,
    sb: number,
    ar: number,
    ag: number,
    ab: number,
    mouse: { x: number; y: number; active: boolean },
    cb: ArcadeRuntimeCallbacks
  ): void {
    if (this.damageFlash > 0) {
      this.damageFlash = Math.max(0, this.damageFlash - dt * 2.2);
      ctx.fillStyle = `rgba(239, 68, 68, ${(this.damageFlash * 0.35).toFixed(2)})`;
      ctx.fillRect(0, 0, width, height);
    }

    if (this.game === "defender") {
      const paused = this.finished || Boolean(this.draftChoices);
      const slowMult = Math.pow(0.65, this.countUpgrade("chrono"));
      const swarmLv = this.countUpgrade("swarm");
      const droneLv = this.countUpgrade("drone");

      if (!paused) {
        // Wave progression (non-boss waves trigger Roguelike Upgrade Draft when waveTimer finishes!)
        if (!this.boss) {
          this.waveTimer -= dt;
          if (this.waveTimer <= 0) {
            this.openDraft();
          }
        }

        // Spawn enemies
        const baseInterval = Math.max(0.32, 0.92 - this.wave * 0.08);
        const spawnEvery = baseInterval / (1 + swarmLv * 0.6);
        this.spawnAccum += dt;
        const maxEnemies = 12 + swarmLv * 6;
        if (this.spawnAccum >= spawnEvery && this.enemies.length < maxEnemies) {
          this.spawnAccum = 0;
          const gold = Math.random() < 0.22;
          const armored = !gold && this.wave >= 2 && Math.random() < 0.25;
          this.enemies.push({
            x: 60 + Math.random() * Math.max(80, width - 120),
            y: -36,
            vx: (Math.random() - 0.5) * (gold ? 150 : 85),
            vy: ((gold ? 120 : 66) + this.wave * 11 + Math.random() * 42) * slowMult,
            r: armored ? 34 : gold ? 22 : 26 + Math.random() * 8,
            hp: armored ? 2 : 1,
            maxHp: armored ? 2 : 1,
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 3.2,
            sides: armored ? 6 : gold ? 4 : 5,
            gold,
          });
        }

        // Update Giant 3D Boss
        if (this.boss) {
          const b = this.boss;
          b.x += b.vx * slowMult * dt;
          b.rot += 1.1 * dt;
          if (b.x < b.scale + 40 || b.x > width - b.scale - 40) b.vx *= -1;
        }

        // Auto AI Drone orbiting turret!
        if (droneLv > 0) {
          this.droneAngle += dt * 2.2;
          this.droneTimer += dt;
          const fireRate = Math.max(0.38, 0.88 - (droneLv - 1) * 0.16);
          if (this.droneTimer >= fireRate) {
            this.droneTimer = 0;
            const dx = width * 0.5 + Math.cos(this.droneAngle) * 62;
            const dy = height - 46 + Math.sin(this.droneAngle) * 26;
            const target = this.boss
              ? { x: this.boss.x, y: this.boss.y }
              : this.enemies[0]
              ? { x: this.enemies[0].x, y: this.enemies[0].y }
              : null;
            if (target) {
              this.fireSingleRay(dx, dy, target.x, target.y, width, cb, true);
              this.emitUpdate();
            }
          }
        }
      }

      // Draw subtle lock-on circles around shootable falling 3D shapes
      const rain = cb.getRain();
      for (let i = 0; i < rain.length; i++) {
        const s = rain[i];
        if (s.y < 12 || s.y > height - 24) continue;
        ctx.strokeStyle =
          s.pattern === "rare"
            ? `hsla(${s.rareHue | 0}, 95%, 68%, 0.78)`
            : `rgba(${ar},${ag},${ab},0.28)`;
        ctx.lineWidth = s.pattern === "rare" ? 2 : 1;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.baseScale * s.z * 1.1, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Draw Giant 3D Polyhedron Boss!
      if (this.boss) {
        const b = this.boss;
        projectAndDrawPoly(
          ctx, b.x, b.y, b.rot, b.rot * 1.3, b.rot * 0.6, b.scale, 3,
          248, 113, 113, true, false, 0.96, 2.4, false
        );
        projectAndDrawPoly(
          ctx, b.x, b.y, -b.rot * 1.6, b.rot, 0, b.scale * 0.55, 1,
          253, 224, 71, true, false, 0.92, 1.6, false
        );
        // Boss HP bar
        const barW = 120;
        const pct = Math.max(0, b.hp / b.maxHp);
        ctx.fillStyle = "rgba(0,0,0,0.65)";
        ctx.fillRect(b.x - barW * 0.5, b.y - b.scale - 22, barW, 7);
        ctx.fillStyle = "#ef4444";
        ctx.fillRect(b.x - barW * 0.5, b.y - b.scale - 22, barW * pct, 7);
      }

      // Draw & update enemies
      const aliveEnemies: DefenderEnemy[] = [];
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (!paused) {
          e.x += e.vx * slowMult * dt;
          e.y += e.vy * dt;
          e.rot += e.vrot * dt;
          if (e.x < e.r + 18 || e.x > width - e.r - 18) e.vx *= -1;
        }
        if (e.y > height + 24) {
          if (!paused) {
            this.shields -= 1;
            this.combo = 0;
            this.damageFlash = 0.85;
            if (this.shields <= 0) {
              this.shields = 0;
              this.finished = true;
            }
            this.emitUpdate();
          }
          continue;
        }
        ctx.save();
        ctx.translate(e.x, e.y);
        ctx.rotate(e.rot);
        ctx.beginPath();
        for (let k = 0; k < e.sides; k++) {
          const ang = (k / e.sides) * Math.PI * 2;
          const px = Math.cos(ang) * e.r;
          const py = Math.sin(ang) * e.r;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = e.gold ? "rgba(251,191,36,0.26)" : e.maxHp > 1 ? "rgba(239,68,68,0.22)" : `rgba(${sr},${sg},${sb},0.24)`;
        ctx.fill();
        ctx.strokeStyle = e.gold ? "#fde047" : e.maxHp > 1 ? "#f87171" : `rgba(${ar},${ag},${ab},0.96)`;
        ctx.lineWidth = e.maxHp > 1 ? 2.6 : 2;
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(0, 0, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        aliveEnemies.push(e);
      }
      this.enemies = aliveEnemies;

      // Orbiting Auto AI Drone
      if (droneLv > 0) {
        const dx = width * 0.5 + Math.cos(this.droneAngle) * 62;
        const dy = height - 46 + Math.sin(this.droneAngle) * 26;
        ctx.fillStyle = "#38bdf8";
        ctx.beginPath();
        ctx.arc(dx, dy, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Rotating Laser Turret at bottom center
      const turretX = width * 0.5;
      const turretY = height - 26;
      const aimAngle = mouse.active ? Math.atan2(mouse.y - turretY, mouse.x - turretX) : -Math.PI / 2;
      ctx.save();
      ctx.translate(turretX, turretY);
      ctx.rotate(aimAngle);
      ctx.fillStyle = "rgba(10,14,24,0.92)";
      ctx.strokeStyle = `rgba(${ar},${ag},${ab},0.95)`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(8, -4.5);
      ctx.lineTo(29, -4.5);
      ctx.moveTo(8, 4.5);
      ctx.lineTo(29, 4.5);
      ctx.stroke();
      ctx.restore();

      // Lightning Arcs
      const aliveArcs: LightningArc[] = [];
      for (let i = 0; i < this.arcs.length; i++) {
        const a = this.arcs[i];
        a.life += dt;
        if (a.life < a.maxLife) {
          const alpha = 1 - a.life / a.maxLife;
          const midX = (a.x1 + a.x2) * 0.5 + (Math.random() - 0.5) * 28;
          const midY = (a.y1 + a.y2) * 0.5 + (Math.random() - 0.5) * 28;
          ctx.strokeStyle = `rgba(125, 211, 252, ${alpha.toFixed(2)})`;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(a.x1, a.y1);
          ctx.lineTo(midX, midY);
          ctx.lineTo(a.x2, a.y2);
          ctx.stroke();
          aliveArcs.push(a);
        }
      }
      this.arcs = aliveArcs;

      // Laser Beams
      const aliveLasers: LaserBeam[] = [];
      for (let i = 0; i < this.lasers.length; i++) {
        const l = this.lasers[i];
        l.life += dt;
        if (l.life < l.maxLife) {
          const alpha = 1 - l.life / l.maxLife;
          ctx.strokeStyle = `rgba(${ar},${ag},${ab},${(alpha * 0.65).toFixed(2)})`;
          ctx.lineWidth = l.width * 2.1;
          ctx.beginPath();
          ctx.moveTo(l.x1, l.y1);
          ctx.lineTo(l.x2, l.y2);
          ctx.stroke();
          ctx.strokeStyle = l.color;
          ctx.globalAlpha = alpha;
          ctx.lineWidth = l.width;
          ctx.beginPath();
          ctx.moveTo(l.x1, l.y1);
          ctx.lineTo(l.x2, l.y2);
          ctx.stroke();
          ctx.globalAlpha = 1;
          aliveLasers.push(l);
        }
      }
      this.lasers = aliveLasers;

      // Aiming Crosshair
      if (mouse.active && !paused) {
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
    } else if (this.game === "stars") {
      // Update Combo Chain Timer
      if (this.chainTimer > 0) {
        this.chainTimer -= dt;
        if (this.chainTimer <= 0) {
          this.chainTimer = 0;
          this.combo = 0;
          this.chainHistory = [];
          this.emitUpdate();
        }
      }

      // Golden Supernova Star spawner
      if (this.goldenStar) {
        this.goldenStar.life += dt;
        if (this.goldenStar.life >= this.goldenStar.maxLife) {
          this.goldenStar = null;
          this.goldenCooldown = 5 + Math.random() * 4;
        }
      } else {
        this.goldenCooldown -= dt;
        if (this.goldenCooldown <= 0) {
          this.goldenStar = {
            x: width * (0.14 + Math.random() * 0.72),
            y: height * (0.18 + Math.random() * 0.66),
            life: 0,
            maxLife: 6.5,
          };
        }
      }

      // Render completed Constellation Loop Nova polygons
      const aliveNovas: StarNovaPoly[] = [];
      for (let i = 0; i < this.starNovas.length; i++) {
        const nv = this.starNovas[i];
        nv.life += dt;
        if (nv.life < nv.maxLife && nv.pts.length >= 3) {
          const alpha = (1 - nv.life / nv.maxLife) * 0.34;
          ctx.fillStyle = `rgba(${ar},${ag},${ab},${alpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.moveTo(nv.pts[0].x, nv.pts[0].y);
          for (let k = 1; k < nv.pts.length; k++) ctx.lineTo(nv.pts[k].x, nv.pts[k].y);
          ctx.closePath();
          ctx.fill();
          aliveNovas.push(nv);
        }
      }
      this.starNovas = aliveNovas;

      // Render woven starlight links + traveling pulses
      for (let i = 0; i < this.starLinks.length; i++) {
        const l = this.starLinks[i];
        l.pulse = (l.pulse + dt * 0.55) % 1;
        l.alpha = Math.max(0.28, l.alpha - dt * 0.03);
        ctx.strokeStyle = `rgba(${sr},${sg},${sb},${(l.alpha * 0.82).toFixed(2)})`;
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(l.ax, l.ay);
        ctx.lineTo(l.bx, l.by);
        ctx.stroke();

        const px = l.ax + (l.bx - l.ax) * l.pulse;
        const py = l.ay + (l.by - l.ay) * l.pulse;
        ctx.fillStyle = "rgba(255,255,255,0.92)";
        ctx.beginPath();
        ctx.arc(px, py, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Active chain head: shrinking combo countdown ring + live laser guide to cursor!
      const head = this.chainHistory[this.chainHistory.length - 1];
      if (head && this.chainTimer > 0) {
        const pct = Math.min(1, this.chainTimer / this.chainMaxTime);
        ctx.strokeStyle = pct < 0.3 ? "#f87171" : `rgba(${ar},${ag},${ab},0.95)`;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(head.x, head.y, 18, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
        ctx.stroke();

        if (mouse.active) {
          ctx.setLineDash([5, 5]);
          ctx.strokeStyle = `rgba(${ar},${ag},${ab},0.75)`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(head.x, head.y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      // Draw Golden Supernova Star
      if (this.goldenStar) {
        const g = this.goldenStar;
        const r = 10 + Math.sin(timeSec * 8) * 3;
        ctx.strokeStyle = "rgba(253,224,71,0.9)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(g.x, g.y, r + 9, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "#fef08a";
        ctx.beginPath();
        ctx.arc(g.x, g.y, r * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (this.game === "neural") {
      // Update watch/success timers
      if (this.neuralPhase === "watch") {
        this.neuralWatchTimer -= dt;
        if (this.neuralWatchTimer <= 0) {
          if (this.neuralWatchIdx < this.neuralSeq.length) {
            const nodeIdx = this.neuralSeq[this.neuralWatchIdx];
            this.neuralNodes[nodeIdx].flash = 1;
            const pos = this.getNeuralPos(nodeIdx, width, height);
            cb.pushRing({ x: pos.x, y: pos.y, radius: 10, maxRadius: 72, alpha: 0.85, hueShift: 15 });
            this.neuralWatchIdx += 1;
            this.neuralWatchTimer = Math.max(0.42, 0.74 - this.neuralLevel * 0.04);
          } else {
            this.neuralPhase = "recall";
            this.neuralRecallStart = performance.now();
            this.emitUpdate();
          }
        }
      } else if (this.neuralPhase === "success") {
        this.neuralWatchTimer -= dt;
        if (this.neuralWatchTimer <= 0) {
          this.beginNeuralLevel(this.neuralLevel + 1);
          this.emitUpdate();
        }
      }

      // Draw symmetric synaptic network edges
      const coords = this.neuralNodes.map((_, i) => this.getNeuralPos(i, width, height));
      ctx.strokeStyle = `rgba(${sr},${sg},${sb},0.22)`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let i = 0; i < coords.length; i++) {
        for (let j = i + 1; j < coords.length; j++) {
          if (Math.hypot(coords[i].x - coords[j].x, coords[i].y - coords[j].y) < Math.min(width, height) * 0.45) {
            ctx.moveTo(coords[i].x, coords[i].y);
            ctx.lineTo(coords[j].x, coords[j].y);
          }
        }
      }
      ctx.stroke();

      // Highlight already-recalled path edges!
      if (this.neuralPhase === "recall" && this.neuralRecallIdx > 1) {
        ctx.strokeStyle = `rgba(${ar},${ag},${ab},0.92)`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let k = 1; k < this.neuralRecallIdx; k++) {
          const a = coords[this.neuralSeq[k - 1]];
          const b = coords[this.neuralSeq[k]];
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
        }
        ctx.stroke();
      }

      // Draw all 9 large glowing Neural Nodes
      for (let i = 0; i < this.neuralNodes.length; i++) {
        const n = this.neuralNodes[i];
        n.flash = Math.max(0, n.flash - dt * 1.9);
        n.errFlash = Math.max(0, n.errFlash - dt * 1.8);
        const pos = coords[i];
        const lit = n.flash > 0.05;
        const err = n.errFlash > 0.05;

        ctx.fillStyle = err
          ? `rgba(239,68,68,${(0.35 + n.errFlash * 0.6).toFixed(2)})`
          : lit
          ? `rgba(${ar},${ag},${ab},${(0.35 + n.flash * 0.65).toFixed(2)})`
          : "rgba(12, 16, 26, 0.85)";
        ctx.strokeStyle = err
          ? "#f87171"
          : lit
          ? "#ffffff"
          : `rgba(${sr},${sg},${sb},0.72)`;
        ctx.lineWidth = lit || err ? 3 : 2;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 24 + n.flash * 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = lit ? "#ffffff" : `rgba(${ar},${ag},${ab},0.9)`;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 6 + n.flash * 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Shared Floating Score Popups
    const aliveFloats: FloatText[] = [];
    ctx.font = "700 15px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textAlign = "center";
    for (let i = 0; i < this.floats.length; i++) {
      const f = this.floats[i];
      f.life += dt;
      f.y -= 48 * dt;
      if (f.life < f.maxLife) {
        ctx.globalAlpha = 1 - f.life / f.maxLife;
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, f.y);
        aliveFloats.push(f);
      }
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = "start";
    this.floats = aliveFloats;
  }

  emitUpdate(): void {
    window.dispatchEvent(
      new CustomEvent<ArcadeUpdateDetail>("canvas-arcade-update", {
        detail: {
          game: this.game,
          score: this.score,
          best: this.best,
          wave: this.wave,
          shields: this.shields,
          maxShields: this.maxShields,
          combo: this.combo,
          bestCombo: this.bestCombo,
          bossHpPct: this.boss ? Math.max(0, Math.round((this.boss.hp / this.boss.maxHp) * 100)) : null,
          draftChoices: this.draftChoices,
          activeUpgrades: [...this.upgrades],
          neuralPhase: this.neuralPhase,
          neuralLevel: this.neuralLevel,
          finished: this.finished,
        },
      })
    );
  }
}

