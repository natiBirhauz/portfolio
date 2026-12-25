export type BotActionType =
  | "scroll"
  | "palette"
  | "mode"
  | "dynamic"
  | "burst"
  | "lang"
  | "project"
  | "surprise"
  | "game";

export interface BotAction {
  type: BotActionType;
  value: string;
}

const ACTION_TAG_REGEX = /\[\[ACTION:([a-z]+)(?::([a-z0-9_-]+))?\]\]/gi;

export function parseBotActions(text: string): { cleanText: string; actions: BotAction[] } {
  const actions: BotAction[] = [];
  const cleanText = text
    .replace(ACTION_TAG_REGEX, (_, rawType: string, rawValue?: string) => {
      const type = rawType.toLowerCase() as BotActionType;
      actions.push({ type, value: (rawValue || "").toLowerCase() });
      return "";
    })
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return { cleanText, actions };
}

export function stripPartialActionTag(text: string): string {
  return text
    .replace(ACTION_TAG_REGEX, "")
    .replace(/\[\[[^\]]*$/i, "");
}

export function dispatchBotAction(action: BotAction): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<BotAction>("nati-bot-action", { detail: action }));
}

export function describeBotAction(action: BotAction, isHe: boolean): string {
  switch (action.type) {
    case "scroll": {
      const mapHe: Record<string, string> = {
        about: "גללתי לאודות",
        projects: "גללתי לפרויקטים",
        "skills-section": "גללתי לכישורים",
        contact: "גללתי לצור קשר",
      };
      const mapEn: Record<string, string> = {
        about: "Scrolled to About",
        projects: "Scrolled to Projects",
        "skills-section": "Scrolled to Skills",
        contact: "Scrolled to Contact",
      };
      return isHe ? mapHe[action.value] || "ניווט בוצע" : mapEn[action.value] || "Navigated";
    }
    case "palette": {
      const mapHe: Record<string, string> = {
        emerald: "צבע שונה לירוק",
        cyan: "צבע שונה לכחול",
        violet: "צבע שונה לסגול",
        red: "צבע שונה לאדום",
        amber: "צבע שונה לזהב",
        aurora: "צבע שונה לצבעוני",
        mono: "צבע שונה ללבן-אפור",
      };
      const mapEn: Record<string, string> = {
        emerald: "Palette → Green",
        cyan: "Palette → Blue",
        violet: "Palette → Purple",
        red: "Palette → Red",
        amber: "Palette → Gold",
        aurora: "Palette → Colorful",
        mono: "Palette → Silver",
      };
      return isHe ? mapHe[action.value] || "צבע עודכן" : mapEn[action.value] || "Palette updated";
    }
    case "mode": {
      const mapHe: Record<string, string> = {
        core: "רקע: משולשים",
        hexagons: "רקע: חלת דבש",
        shards: "רקע: קריסטלים",
        neural: "רקע: נוירונים",
        quantum: "רקע: גלי אנרגיה",
        vortex: "רקע: ספירלה",
        matrix: "רקע: גשם קוד",
        stars: "רקע: שמי כוכבים",
      };
      const mapEn: Record<string, string> = {
        core: "Background → Triangles",
        hexagons: "Background → Honeycomb",
        shards: "Background → Crystals",
        neural: "Background → Neural Net",
        quantum: "Background → Energy Waves",
        vortex: "Background → Vortex",
        matrix: "Background → Code Rain",
        stars: "Background → Starfield",
      };
      return isHe ? mapHe[action.value] || "רקע עודכן" : mapEn[action.value] || "Background updated";
    }
    case "dynamic":
      return isHe
        ? action.value === "off"
          ? "מעבר צבעים כובה"
          : "מעבר צבעים חי הופעל"
        : action.value === "off"
        ? "Color Flow OFF"
        : "Live Color Flow ON";
    case "burst":
      return isHe ? "בום! זיקוקים הופעלו" : "BOOM! Fireworks launched";
    case "surprise":
      return isHe ? "הגרלתי שילוב רקע חדש 🎲" : "Rolled a surprise theme 🎲";
    case "game":
      return isHe
        ? action.value === "stars"
          ? "משחק Star Combo הופעל ✨"
          : action.value === "neural"
          ? "משחק Neural Path הופעל 🧠"
          : "משחק Polygon Defender הופעל 🎯"
        : action.value === "stars"
        ? "Launched Star Combo ✨"
        : action.value === "neural"
        ? "Launched Neural Path 🧠"
        : "Launched Polygon Defender 🎯";
    case "lang":
      return action.value === "en" ? "Switched to English" : "עברתי לעברית";
    case "project":
      return isHe ? "נפתח פירוט טכני" : "Opened Case Study";
    default:
      return isHe ? "פעולה בוצעה" : "Action executed";
  }
}
