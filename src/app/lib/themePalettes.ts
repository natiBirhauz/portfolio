export type CanvasPalette =
  | "emerald"
  | "cyan"
  | "violet"
  | "red"
  | "amber"
  | "aurora"
  | "mono";

export interface PaletteThemeSpec {
  id: CanvasPalette;
  labelEn: string;
  labelHe: string;
  hueBase: number;
  hueSpread: number;
  satBase: number;
  satLightBoost: number;
  strokeRgb: [number, number, number];
  altRgb: [number, number, number];
  glowRgb: [number, number, number];
  accentHex: string;
  accent2Hex: string;
  accentLightHex: string;
  swatchClass: string;
  ringClass: string;
}

export const PALETTE_THEMES: Record<CanvasPalette, PaletteThemeSpec> = {
  emerald: {
    id: "emerald",
    labelEn: "Green",
    labelHe: "ירוק",
    hueBase: 156,
    hueSpread: 26,
    satBase: 26,
    satLightBoost: 46,
    strokeRgb: [16, 185, 129],
    altRgb: [56, 189, 248],
    glowRgb: [16, 185, 129],
    accentHex: "#10b981",
    accent2Hex: "#14b8a6",
    accentLightHex: "#6ee7b7",
    swatchClass: "from-emerald-400 to-teal-500",
    ringClass: "ring-emerald-400/60",
  },
  cyan: {
    id: "cyan",
    labelEn: "Blue",
    labelHe: "כחול",
    hueBase: 196,
    hueSpread: 28,
    satBase: 32,
    satLightBoost: 50,
    strokeRgb: [14, 165, 233],
    altRgb: [96, 165, 250],
    glowRgb: [56, 189, 248],
    accentHex: "#0ea5e9",
    accent2Hex: "#3b82f6",
    accentLightHex: "#7dd3fc",
    swatchClass: "from-sky-400 to-blue-500",
    ringClass: "ring-sky-400/60",
  },
  violet: {
    id: "violet",
    labelEn: "Purple",
    labelHe: "סגול",
    hueBase: 266,
    hueSpread: 38,
    satBase: 34,
    satLightBoost: 48,
    strokeRgb: [168, 85, 247],
    altRgb: [236, 72, 153],
    glowRgb: [192, 132, 252],
    accentHex: "#a855f7",
    accent2Hex: "#ec4899",
    accentLightHex: "#d8b4fe",
    swatchClass: "from-violet-400 to-fuchsia-500",
    ringClass: "ring-violet-400/60",
  },
  red: {
    id: "red",
    labelEn: "Red",
    labelHe: "אדום",
    hueBase: 354,
    hueSpread: 22,
    satBase: 38,
    satLightBoost: 50,
    strokeRgb: [239, 68, 68],
    altRgb: [244, 63, 94],
    glowRgb: [248, 113, 113],
    accentHex: "#ef4444",
    accent2Hex: "#f43f5e",
    accentLightHex: "#fca5a5",
    swatchClass: "from-red-500 to-rose-500",
    ringClass: "ring-red-400/60",
  },
  amber: {
    id: "amber",
    labelEn: "Gold",
    labelHe: "זהב",
    hueBase: 34,
    hueSpread: 20,
    satBase: 36,
    satLightBoost: 48,
    strokeRgb: [245, 158, 11],
    altRgb: [249, 115, 22],
    glowRgb: [251, 191, 36],
    accentHex: "#f59e0b",
    accent2Hex: "#f97316",
    accentLightHex: "#fcd34d",
    swatchClass: "from-amber-400 to-orange-500",
    ringClass: "ring-amber-400/60",
  },
  aurora: {
    id: "aurora",
    labelEn: "Colorful",
    labelHe: "צבעוני",
    hueBase: 162,
    hueSpread: 115,
    satBase: 34,
    satLightBoost: 50,
    strokeRgb: [20, 184, 166],
    altRgb: [168, 85, 247],
    glowRgb: [45, 212, 191],
    accentHex: "#14b8a6",
    accent2Hex: "#a855f7",
    accentLightHex: "#5eead4",
    swatchClass: "from-emerald-400 via-sky-400 to-violet-500",
    ringClass: "ring-teal-400/60",
  },
  mono: {
    id: "mono",
    labelEn: "Silver",
    labelHe: "לבן-אפור",
    hueBase: 215,
    hueSpread: 10,
    satBase: 6,
    satLightBoost: 10,
    strokeRgb: [212, 212, 216],
    altRgb: [161, 161, 170],
    glowRgb: [228, 228, 231],
    accentHex: "#e4e4e7",
    accent2Hex: "#a1a1aa",
    accentLightHex: "#f4f4f5",
    swatchClass: "from-zinc-100 to-zinc-500",
    ringClass: "ring-zinc-300/60",
  },
};

export const PALETTE_LIST: PaletteThemeSpec[] = [
  PALETTE_THEMES.emerald,
  PALETTE_THEMES.cyan,
  PALETTE_THEMES.violet,
  PALETTE_THEMES.red,
  PALETTE_THEMES.amber,
  PALETTE_THEMES.aurora,
  PALETTE_THEMES.mono,
];

export function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const sn = s / 100;
  const ln = l / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const hp = (((h % 360) + 360) % 360) / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  let r1 = 0, g1 = 0, b1 = 0;

  if (hp < 1) [r1, g1, b1] = [c, x, 0];
  else if (hp < 2) [r1, g1, b1] = [x, c, 0];
  else if (hp < 3) [r1, g1, b1] = [0, c, x];
  else if (hp < 4) [r1, g1, b1] = [0, x, c];
  else if (hp < 5) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];

  const m = ln - c / 2;
  return [
    Math.round((r1 + m) * 255),
    Math.round((g1 + m) * 255),
    Math.round((b1 + m) * 255),
  ];
}

export function applySiteAccent(
  rgb: [number, number, number],
  rgb2: [number, number, number]
): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const [r, g, b] = rgb;
  const [r2, g2, b2] = rgb2;
  const lr = Math.min(255, Math.round(r + (255 - r) * 0.42));
  const lg = Math.min(255, Math.round(g + (255 - g) * 0.42));
  const lb = Math.min(255, Math.round(b + (255 - b) * 0.42));

  root.style.setProperty("--accent", `rgb(${r}, ${g}, ${b})`);
  root.style.setProperty("--accent-2", `rgb(${r2}, ${g2}, ${b2})`);
  root.style.setProperty("--accent-light", `rgb(${lr}, ${lg}, ${lb})`);
  root.style.setProperty("--accent-rgb", `${r}, ${g}, ${b}`);
  root.style.setProperty("--accent-2-rgb", `${r2}, ${g2}, ${b2}`);
}

export function applyPaletteTheme(palette: CanvasPalette): void {
  const spec = PALETTE_THEMES[palette] ?? PALETTE_THEMES.emerald;
  applySiteAccent(spec.strokeRgb, spec.altRgb);
}
