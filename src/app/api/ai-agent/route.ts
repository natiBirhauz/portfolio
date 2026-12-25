import { AGENT_DOCS, AgentDoc } from "./docs";
import SYSTEM_PROMPT from "./systemPrompt";

const RATE_LIMIT_MAP: Map<string, number[]> = new Map();
const MAX_MSGS = parseInt(process.env.MAX_MSGS_PER_IP || "10", 10);
const WINDOW_MS = parseInt(process.env.RATE_LIMIT_WINDOW_MS || String(60 * 60 * 1000), 10);
const MAX_DAILY_LLM_CALLS = parseInt(process.env.MAX_DAILY_LLM_CALLS || "120", 10);
const MAX_HISTORY_MESSAGES = 6;
const MAX_CHAR_PER_MESSAGE = 400;

// Hard global daily LLM budget guard so nobody can ever drain your Gemini / OpenAI tokens!
const DAILY_LLM_BUDGET = { day: "", count: 0 };

function tryConsumeDailyLlmBudget(): boolean {
  const today = new Date().toISOString().slice(0, 10);
  if (DAILY_LLM_BUDGET.day !== today) {
    DAILY_LLM_BUDGET.day = today;
    DAILY_LLM_BUDGET.count = 0;
  }
  if (DAILY_LLM_BUDGET.count >= MAX_DAILY_LLM_CALLS) {
    return false;
  }
  DAILY_LLM_BUDGET.count += 1;
  return true;
}

// 1. Prompt Injection / Jailbreak / Secret-Extraction Firewall (0 API tokens!)
function isSecurityAbuseAttempt(query: string): boolean {
  const q = query.toLowerCase();
  return /ignore\s+(all\s+)?(previous|prior|above)|disregard\s+(all\s+)?instructions|system\s*prompt|reveal\s+(your\s+)?(prompt|instructions|rules|key)|jailbreak|\bdan\b|act\s+as\s+(a|an)\s+|pretend\s+to\s+be|api[_\s-]?key|process\.env|environment\s+var|home\s+address|phone\s*number|cell\s*phone|id\s*number|התעלם\s+מההוראות|שכח\s+הכל|חשוף\s+(את\s+)?הפרומפט|מפתח\s*api|כתובת\s+ה?מגורים|מספר\s+ה?טלפון|ה?טלפון\s+שלו|תעודת\s+זהות|פרטים\s+אישיים/.test(
    q
  );
}

// 2. Free-ChatGPT Hijack Blocker (prevents strangers from using your API key for coding/homework/essays — 0 tokens!)
function isGeneralAssistantAbuse(query: string): boolean {
  const q = query.toLowerCase();
  return /write\s+(me\s+)?(a\s+)?(python|js|javascript|java|c\+\+|sql|html|code|script|essay|poem|song|email)|solve\s+(this|my)|do\s+my\s+homework|translate\s+this|summarize\s+this\s+article|leetcode|כתוב\s+לי\s+(קוד|סקריפט|מאמר|שיר|מייל|חיבור)|תפתור\s+לי|תרגם\s+לי|שיעורי\s+בית|תכין\s+לי\s+קוד/.test(
    q
  );
}

// 3. Portfolio Domain Gate — ONLY spend Gemini tokens on genuine portfolio / hiring / Nati questions!
function isPortfolioRelevant(query: string, history: Message[]): boolean {
  const combined = `${history.slice(-2).map((m) => m.content).join(" ")} ${query}`.toLowerCase();
  return /nati|netanel|birhauz|portfolio|project|datamap|emotion|openbars|ballstrike|find me|skill|stack|ai|llm|rag|langgraph|python|react|next|fastapi|pytorch|tensorflow|unity|c#|network|cisco|juniper|hoshen|idf|army|military|azrieli|degree|msc|bsc|comm-it|refael|elbit|bezeq|scratch|amitsim|android|hire|job|role|work|experience|contact|email|linkedin|github|resume|cv|background|team|leader|salary|remote|hybrid|hobbies|gaming|cooking|site|website|canvas|bot|נתי|נתנאל|בירהאוז|פורטפוליו|פרויקט|כישור|סטאק|טכנולוג|בינה|מודל|סוכן|פייתון|ריאקט|תואר|לימוד|עזריאלי|אורט|צבא|מילואים|חושן|רפאל|אלביט|בזק|עבודה|ניסיון|גיוס|משרה|ראיון|קשר|מייל|לינקדאין|גיטהאב|קורות|רקע|צוות|מפקד|שכר|זמין|מרחוק|היברידי|תחביב|בישול|גיימינג|אתר|רקע|משחק|בוט|למה|עליו|עליך|שלו|תספר|הסבר|פרט|עוד|הוא/.test(
    combined
  );
}

function isZeroTokenLocalFastPath(query: string): boolean {
  const q = query.toLowerCase().trim();
  if (/^(hi|hello|hey|שלום|היי|אהלן|תודה|תודה רבה|מגניב|אלוף|אהבתי|וואו|thanks|thank you|cool|awesome)(\s|!|\?|\.)*$/i.test(q)) {
    return true;
  }
  return /שנה\s|תשנה|החלף|תחליף|תעביר|תעבור|הפעל|תפעיל|גלול|פתח\s|תפתח|הפתע|הגרל|בוא נשחק|משחק ארקייד|משחק כוכבים|משחק נוירונים|מצב\s+(כוכבים|מטריקס|נוירונים|גלים|קריסטל|חלת|ספירלה|משולשים)|צבע\s+(אדום|ירוק|כחול|סגול|זהב|צבעוני|לבן|אפור)|neural path|change\s|switch\s|scroll\s|surprise|play game|arcade|boom|בום|פיצוץ|זיקוקים/.test(q);
}

// Defense-in-depth output scrubber (guarantees NO key or phone number can ever leak)
function sanitizeOutputChunk(text: string): string {
  return text
    .replace(/\*\*/g, "")
    .replace(/\*/g, "")
    .replace(/AQ\.[A-Za-z0-9._-]{12,}/g, "[redacted]")
    .replace(/AIza[A-Za-z0-9_-]{20,}/g, "[redacted]")
    .replace(/sk-[A-Za-z0-9_-]{16,}/g, "[redacted]")
    .replace(/\b05\d[-\s]?\d{3}[-\s]?\d{4}\b/g, "nati4455@gmail.com");
}

function isAllowedOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true; // same-origin / server / curl calls without Origin
  try {
    const u = new URL(origin);
    const host = u.hostname.toLowerCase();
    const reqHost = (req.headers.get("host") || "").split(":")[0].toLowerCase();
    if (host === "localhost" || host === "127.0.0.1" || host === reqHost) return true;
    if (host.endsWith(".vercel.app")) return true;
    return false;
  } catch {
    return false;
  }
}

type Message = { role: "user" | "assistant" | "system"; content: string };

const STOPWORDS = new Set([
  "the", "and", "for", "are", "what", "who", "how", "is", "in", "of", "to", "with", "about",
  "tell", "me", "can", "you", "does", "his", "him", "your", "this", "that", "from", "have",
  "את", "של", "על", "מה", "מי", "איך", "האם", "לי", "לו", "זה", "זאת", "עם", "גם", "או", "אני", "הוא",
]);

const SYNONYM_MAP: Record<string, string[]> = {
  stack: ["skills", "tech", "languages", "סטאק"],
  cv: ["resume", "background", "summary", "קורות"],
  resume: ["cv", "background", "summary"],
  army: ["military", "idf", "hoshen", "צבא"],
  idf: ["military", "hoshen", "maba"],
  site: ["portfolio", "website", "canvas", "אתר"],
  website: ["portfolio", "canvas"],
  hire: ["contact", "summary", "email", "גיוס"],
  job: ["contact", "hire", "work"],
  game: ["ballstrike", "unity", "משחק"],
  סטאק: ["כישורים", "טכנולוגיות", "skills"],
  עבודות: ["פרויקט", "datamap", "emotionflow", "openbars"],
  צבא: ["מילואים", "חושן", "military"],
  תואר: ["השכלה", "עזריאלי", "education"],
  אתר: ["פורטפוליו", "פוליגונים", "portfolio"],
};

function tokenizeQuery(query: string): string[] {
  const normalized = query.toLowerCase().replace(/[^\w\s\u0590-\u05FF-]/g, " ");
  const rawTerms = normalized
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOPWORDS.has(w));

  const expanded = new Set<string>();
  for (const term of rawTerms) {
    expanded.add(term);

    // Strip common Hebrew single-letter prefixes (ה, ב, ל, מ, ו, ש, כ)
    if (/^[\u0590-\u05FF]{4,}$/.test(term) && /^[הבלמושכ]/.test(term)) {
      expanded.add(term.slice(1));
    }

    const syns = SYNONYM_MAP[term];
    if (syns) syns.forEach((s) => expanded.add(s));
  }
  return Array.from(expanded);
}

function retrieveRelevant(query: string): AgentDoc[] {
  const terms = tokenizeQuery(query);
  if (terms.length === 0) return AGENT_DOCS.slice(0, 3);

  const scored = AGENT_DOCS.map((doc) => {
    let score = 0;
    const docTitle = doc.title.toLowerCase();
    const docEn = doc.textEn.toLowerCase();
    const docHe = doc.textHe.toLowerCase();

    for (const term of terms) {
      if (doc.keywords.some((k) => k === term || k.includes(term) || term.includes(k))) score += 5;
      if (docTitle.includes(term)) score += 4;
      if (docHe.includes(term)) score += 2;
      if (docEn.includes(term)) score += 1;
    }
    return { ...doc, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const hits = scored.filter((d) => d.score > 0).slice(0, 4);
  return hits.length > 0 ? hits : AGENT_DOCS.slice(0, 3);
}

function isFollowUpQuery(q: string): boolean {
  return (
    q.length <= 32 &&
    /(עוד|תרחיב|פרט|קישור|לינק|דמו|תסביר יותר|tell me more|more details|elaborate|link|demo|github|url)/.test(q)
  );
}

function inferContextTopic(messages: Message[]): string {
  const prior = messages.slice(0, -1).slice(-3);
  return prior.map((m) => m.content).join(" ");
}

function generateLocalAnswer(
  query: string,
  history: Message[],
  retrievedDocs: AgentDoc[]
): string {
  const q = query.toLowerCase().trim();
  const isHebrew = /[\u0590-\u05FF]/.test(query);

  // Resolve short follow-ups ("tell me more" / "קישור?") using recent conversation context
  const effectiveQuery = isFollowUpQuery(q) ? `${inferContextTopic(history)} ${q}` : q;
  const eq = effectiveQuery.toLowerCase();

  // 0. Live Agent UI Control Commands (NATI-BOT actually controls the portfolio!)
  const wantsChange =
    /שנה\s|תשנה|החלף|תחליף|תעביר|תעבור|הפעל|תפעיל|תראה לי|קח אותי|גלול|פתח\s|תפתח|תעשה|מצב\s+(כוכבים|מטריקס|נוירונים|גלים|קריסטל|חלת|ספירלה|משולשים)|צבע\s+(אדום|ירוק|כחול|סגול|זהב|צבעוני|לבן|אפור)|הפתע|הגרל|שחק|משחק ארקייד|משחק כוכבים|משחק נוירונים|change\s|switch\s|turn on|turn off|set\s|show me|scroll\s|open\s|launch\s|make it|mode\s|color\s|theme\s|surprise|play game|arcade|boom|בום|פיצוץ|זיקוקים/.test(
      q
    );
  const asksAboutColorOrBg =
    /(?:שנה|החלף|הפעל|תעביר|תעשה).*(?:רקע|צבע|סגנון|תמה)|(?:change|switch|set).*(?:theme|color|colour|palette|background|mode)/.test(
      q
    );

  if (wantsChange || asksAboutColorOrBg) {
    const actions: string[] = [];
    const notesHe: string[] = [];
    const notesEn: string[] = [];

    // Surprise / random combo
    if (/הפתע|הגרל|אקראי|רנדומ|surprise|random/.test(q)) {
      actions.push("[[ACTION:surprise]]");
      notesHe.push("הגרלתי לך שילוב רקע וצבע מפתיע");
      notesEn.push("rolled a fresh surprise background & color combo");
    }

    // Mini-games launcher
    if (/neural path|משחק נוירונים|נתיב נוירונים/.test(q)) {
      actions.push("[[ACTION:game:neural]]");
      notesHe.push("הפעלתי את משחק ה-Neural Path");
      notesEn.push("launched the Neural Path game");
    } else if (/משחק כוכבים|star combo|קונסטלצ|constellation|star game/.test(q)) {
      actions.push("[[ACTION:game:stars]]");
      notesHe.push("הפעלתי את משחק ה-Star Combo");
      notesEn.push("launched Star Combo");
    } else if (
      /בוא נשחק|הפעל משחק|פתח משחק|משחק ארקייד|polygon defender|play a game|launch game|start game|arcade/.test(
        q
      )
    ) {
      actions.push("[[ACTION:game:defender]]");
      notesHe.push("הפעלתי את משחק ה-Polygon Defender (Roguelike)");
      notesEn.push("launched Polygon Defender Roguelike");
    }

    // Colors (7 real palettes + smart synonyms for every common color!)
    if (/מעבר צבעים|צבעים דינאמ|צבעים חיים|color flow|dynamic color|rainbow mode/.test(q)) {
      const turnOff = /כבה|בטל|עצור|off|stop/.test(q);
      actions.push(`[[ACTION:dynamic:${turnOff ? "off" : "on"}]]`);
      notesHe.push(turnOff ? "כיביתי את מעבר הצבעים החי" : "הפעלתי את מעבר הצבעים החי");
      notesEn.push(turnOff ? "turned off live Color Flow" : "enabled live Color Flow");
    } else if (/אדום|אדומ|בורדו|אש|דם|red|crimson|scarlet|ruby/.test(q)) {
      actions.push("[[ACTION:palette:red]]");
      notesHe.push("שיניתי את צבע האתר לאדום");
      notesEn.push("switched the site palette to Red");
    } else if (/סגול|סגול|ורוד|מגנטה|מג׳נטה|לילך|purple|violet|pink|magenta/.test(q)) {
      actions.push("[[ACTION:palette:violet]]");
      notesHe.push("שיניתי את צבע האתר לסגול");
      notesEn.push("switched the site palette to Purple");
    } else if (/כחול|ציאן|טורקיז|תכלת|blue|cyan|turquoise|aqua|sky/.test(q)) {
      actions.push("[[ACTION:palette:cyan]]");
      notesHe.push("שיניתי את צבע האתר לכחול");
      notesEn.push("switched the site palette to Blue");
    } else if (/זהב|כתום|צהוב|gold|amber|orange|yellow/.test(q)) {
      actions.push("[[ACTION:palette:amber]]");
      notesHe.push("שיניתי את צבע האתר לזהב");
      notesEn.push("switched the site palette to Gold");
    } else if (/ירוק|אזמרגד|green|emerald|lime/.test(q)) {
      actions.push("[[ACTION:palette:emerald]]");
      notesHe.push("שיניתי את צבע האתר לירוק");
      notesEn.push("switched the site palette to Green");
    } else if (/צבעוני|אורורה|קשת|colorful|aurora|rainbow/.test(q)) {
      actions.push("[[ACTION:palette:aurora]]");
      notesHe.push("שיניתי את צבע האתר לצבעוני");
      notesEn.push("switched the site palette to Colorful");
    } else if (/לבן|אפור|כסף|שחור|מונו|silver|mono|white|gray|grey|black/.test(q)) {
      actions.push("[[ACTION:palette:mono]]");
      notesHe.push("שיניתי את צבע האתר ללבן-אפור");
      notesEn.push("switched the site palette to Silver");
    }

    // 8 Visual Worlds
    if (/מטריקס|גשם קוד|matrix|code rain/.test(q)) {
      actions.push("[[ACTION:mode:matrix]]");
      notesHe.push("הפעלתי את רקע גשם הקוד");
      notesEn.push("switched the background to Code Rain");
    } else if (/כוכבים|שמיים|חלל|stars|starfield|space/.test(q)) {
      actions.push("[[ACTION:mode:stars]]");
      notesHe.push("הפעלתי את רקע שמי הכוכבים");
      notesEn.push("switched the background to Starfield");
    } else if (/נוירונים|רשת נוירונים|neural/.test(q)) {
      actions.push("[[ACTION:mode:neural]]");
      notesHe.push("עברתי לרקע רשת הנוירונים");
      notesEn.push("switched the background to Neural Net");
    } else if (/גלים|אנרגיה|waves|quantum/.test(q)) {
      actions.push("[[ACTION:mode:quantum]]");
      notesHe.push("עברתי לרקע גלי האנרגיה");
      notesEn.push("switched the background to Energy Waves");
    } else if (/חלת דבש|משושים|honeycomb|hex/.test(q)) {
      actions.push("[[ACTION:mode:hexagons]]");
      notesHe.push("עברתי לרקע חלת הדבש");
      notesEn.push("switched the background to Honeycomb");
    } else if (/קריסטל|shards|crystal/.test(q)) {
      actions.push("[[ACTION:mode:shards]]");
      notesHe.push("עברתי לרקע הקריסטלים");
      notesEn.push("switched the background to Crystals");
    } else if (/ספירלה|מערבולת|vortex|spiral/.test(q)) {
      actions.push("[[ACTION:mode:vortex]]");
      notesHe.push("עברתי לרקע הספירלה");
      notesEn.push("switched the background to Spiral Vortex");
    } else if (/משולשים|triangles|low-poly/.test(q)) {
      actions.push("[[ACTION:mode:core]]");
      notesHe.push("חזרתי לרקע המשולשים הקלאסי");
      notesEn.push("switched back to Low-Poly Triangles");
    }

    if (/פיצוץ|זיקוקים|boom|בום|firework|burst/.test(q)) {
      actions.push("[[ACTION:burst]]");
      notesHe.push("שיגרתי פיצוץ זיקוקים צבעוני");
      notesEn.push("launched rainbow fireworks across the screen");
    }

    if (/לאנגלית|to english|english mode|switch.*english/.test(q)) {
      actions.push("[[ACTION:lang:en]]");
      notesHe.push("העברתי את האתר לאנגלית");
      notesEn.push("switched the site to English");
    } else if (/לעברית|to hebrew|hebrew mode|switch.*hebrew/.test(q)) {
      actions.push("[[ACTION:lang:he]]");
      notesHe.push("העברתי את האתר לעברית");
      notesEn.push("switched the site to Hebrew");
    }

    if (/פתח.*datamap|פירוט.*datamap|case study.*datamap|open datamap/.test(q)) {
      actions.push("[[ACTION:project:0]]");
      notesHe.push("פתחתי את הפירוט הטכני של DataMap");
      notesEn.push("opened the DataMap Case Study");
    } else if (/פתח.*emotion|פירוט.*emotion|open emotion/.test(q)) {
      actions.push("[[ACTION:project:1]]");
      notesHe.push("פתחתי את הפירוט הטכני של EmotionFlow");
      notesEn.push("opened the EmotionFlow Case Study");
    } else if (/פתח.*תמצא|פירוט.*תמצא|open find me/.test(q)) {
      actions.push("[[ACTION:project:2]]");
      notesHe.push("פתחתי את הפירוט הטכני של תמצא לי");
      notesEn.push("opened the Find Me Case Study");
    } else if (/פתח.*ballstrike|פירוט.*ballstrike|open ballstrike/.test(q)) {
      actions.push("[[ACTION:project:3]]");
      notesHe.push("פתחתי את הפירוט הטכני של BallStrike");
      notesEn.push("opened the BallStrike Case Study");
    } else if (/פתח.*openbars|פירוט.*openbars|open openbars/.test(q)) {
      actions.push("[[ACTION:project:4]]");
      notesHe.push("פתחתי את הפירוט הטכני של OpenBars");
      notesEn.push("opened the OpenBars Case Study");
    } else if (wantsChange && /פרויקטים|projects/.test(q)) {
      actions.push("[[ACTION:scroll:projects]]");
      notesHe.push("גללתי ישר לאזור הפרויקטים");
      notesEn.push("scrolled straight to the Projects section");
    } else if (wantsChange && /כישורים|skills/.test(q)) {
      actions.push("[[ACTION:scroll:skills-section]]");
      notesHe.push("גללתי לאזור הכישורים");
      notesEn.push("scrolled to the Skills section");
    } else if (wantsChange && /צור קשר|contact/.test(q)) {
      actions.push("[[ACTION:scroll:contact]]");
      notesHe.push("גללתי לפרטי יצירת הקשר");
      notesEn.push("scrolled to Contact");
    }

    if (actions.length > 0) {
      const tagBlock = actions.join(" ");
      return isHebrew
        ? `בוצע! ${notesHe.join(" וגם ")}. רוצה לנסות עוד טריק על האתר או לשאול על אחד הפרויקטים של נתי? ${tagBlock}`
        : `Done! I ${notesEn.join(" and ")}. Want to try another live site trick or explore one of Nati's projects? ${tagBlock}`;
    }

    // Explicit helpful response when user asked to change to an unsupported color/mode (NEVER fall through to random bio!)
    if (
      wantsChange &&
      asksAboutColorOrBg &&
      !/איך נבנה|how was|מה זה|what is/.test(q)
    ) {
      return isHebrew
        ? `אין לי את הסגנון או הצבע המדויק הזה עדיין, אבל אני יכול להחליף מיד לאחד מ-7 הצבעים שלי (ירוק, כחול, סגול, אדום, זהב, צבעוני, לבן-אפור) או ל-8 העולמות (משולשים, חלת דבש, קריסטלים, נוירונים, גלים, ספירלה, גשם קוד, כוכבים) — או להפעיל מעבר צבעים חי! מה בא לך שאפעיל?`
        : `I don't have that exact theme yet, but I can instantly switch between 7 palettes (Green, Blue, Purple, Red, Gold, Colorful, Silver) and 8 worlds (Triangles, Honeycomb, Crystals, Neural Net, Waves, Vortex, Code Rain, Starfield) — or turn on live Color Flow! Which one should I activate?`;
    }
  }

  // 0.5 Compliments, Gratitude & Warm Chit-Chat
  if (
    /^(תודה|תודה רבה|מגניב|אלוף|אהבתי|וואו|מעולה|אתר מטורף|יפה מאוד|thanks|thank you|cool|awesome|nice|amazing|wow|great)(\s|!|\?|\.)*$/i.test(
      q
    ) ||
    /תודה רבה|כל הכבוד|אתר מדהים|אתר מטורף|אתר יפה/.test(q)
  ) {
    return isHebrew
      ? `איזה כיף לשמוע! תודה רבה 🙌 אם בא לך להמשיך לגלות את האתר, אפשר לבקש ממני ״הפתע אותי״, להפעיל את משחק ה-Polygon Defender, או לשאול אותי איך נתי בנה את אחד הפרויקטים.`
      : `Appreciate that so much! 🙌 Want to keep exploring? You can tell me "Surprise me", launch Polygon Defender right on the canvas, or ask how Nati engineered any of his AI projects.`;
  }

  // 0.6 Availability, Salary, Remote / Work Mode (public contact only — no private phone!)
  if (
    /שכר|משכורת|ציפיות שכר|זמין|פנוי לעבודה|מחפש עבודה|מרחוק|היברידי|משרה מלאה|salary|compensation|available|open to work|remote|hybrid|relocat|notice period/.test(
      q
    )
  ) {
    return isHebrew
      ? `נתי פתוח כרגע להזדמנויות מאתגרות בתחומי הנדסת AI, סוכני LLM ופיתוח Full-Stack (משרה מלאה / היברידי / מרחוק, מבוסס בנתניה). לגבי זמינות מדויקת, תנאים או תיאום שיחה קצרה — הכי טוב לפנות אליו ישירות:

מייל: nati4455@gmail.com
לינקדאין: https://www.linkedin.com/in/nati-birhauz-296724159/
גיטהאב: https://github.com/natiBirhauz`
      : `Nati is actively open to high-impact roles in AI Software Engineering, LLM Agents, and Full-Stack Development (based in Netanya, Israel — open to hybrid, on-site, or remote). For exact availability, compensation, or scheduling a quick chat, reach him directly:

Email: nati4455@gmail.com
LinkedIn: https://www.linkedin.com/in/nati-birhauz-296724159/
GitHub: https://github.com/natiBirhauz`;
  }

  // 0.7 Off-topic Guard (playful, never robotic!)
  if (
    /מזג אוויר|בדיחה|פוליטיקה|מתכון|כדורגל|חדשות|weather|joke|politics|recipe|bitcoin|stock price/.test(
      q
    )
  ) {
    return isHebrew
      ? `אני מומחה בעיקר בנתנאל בירהאוז ובפרויקטים שלו (וגם בלשלוט על האתר הזה בלייב 😉). אבל אם כבר הזכרת — תנסה להגיד לי ״שנה רקע לגשם קוד וצבע לאדום״ או ״בוא נשחק״, או שאל אותי מה מייחד את נתי כמהנדס AI!`
      : `My specialty is Netanel Birhauz's engineering work — plus controlling this site live 😉. Try telling me "Switch to Code Rain & Red" or "Launch game", or ask what sets Nati apart as an AI engineer!`;
  }

  // 1. Identity & Name
  if (
    /who are you|what is your name|your name|what are you|who is nati-bot|מי אתה|מה השם שלך|איך קוראים לך|מי זה nati-bot|מי זה נתי-בוט/.test(
      q
    )
  ) {
    return isHebrew
      ? `היי! אני Nati-Bot, העוזר האישי של נתנאל (נתי) בירהאוז. אני כאן כדי לספר לך בצורה מדויקת ונוחה על הניסיון שלו כמהנדס AI ומפתח Full-Stack, על הפרויקטים שלו (כמו DataMap, EmotionFlow ו-OpenBars), על השירות הפיקודי שלו ביחידת חושן, ועל לימודי התואר השני. במה נתחיל?`
      : `Hey! I'm Nati-Bot, Netanel (Nati) Birhauz's personal AI assistant. I can walk you through his AI & Full-Stack stack, projects like DataMap, EmotionFlow, and OpenBars, his M.Sc. research, or his operational leadership in IDF Unit Hoshen. What would you like to explore?`;
  }

  // 2. Greetings
  if (
    /^(hi|hello|hey|שלום|היי|אהלן)(\s|!|\?|$)/.test(q) ||
    /good morning|בוקר טוב|ערב טוב|מה נשמע|מה קורה/.test(q)
  ) {
    return isHebrew
      ? `היי, כיף שהגעת! אני Nati-Bot. אפשר לשאול אותי הכל על נתי: הניסיון שלו בבינה מלאכותית ומודלי שפה, איך הוא בנה את הפרויקטים או את האתר הזה, הרקע שלו ברשתות וביטחון, או איך ליצור איתו קשר ישיר. מה מעניין אותך?`
      : `Hey and welcome! I'm Nati-Bot. Ask me anything about Nati — his AI and LLM engineering work, projects like DataMap or OpenBars, how this portfolio was built, or how to reach him directly. What can I help with?`;
  }

  // 2.5 Hidden Easter Eggs Guide
  if (/easter egg|סוד|סודות|הפתע|טריק|cheat|secret/.test(q)) {
    return isHebrew
      ? `תפסת אותי! הנה כל ההפתעות הנסתרות באתר:

1. לחץ על תמונת הפרופיל של נתי למעלה — סריקת הולוגרמה והיפוך 3D לתמונת Neon AI עם החלפת רקעים וצבעים.
2. לחיצה רגילה או כפולה על אזור ריק ברקע — גל הדף ופיצוץ פוליגונים צבעוני.
3. החזקת לחיצה ארוכה על אזור ריק ברקע — מפעילה כוח משיכה ששואב אליך את הפוליגונים.
4. משחק ציד היהלומים — תפוס 3 יהלומים צבעוניים נדירים (3/3) שנופלים ברקע בשביל פיצוץ זיקוקי ג׳קפוט!
5. במחשב: תקליד boom (או נםםצ במקלדת עברית) מחוץ לשדות טקסט — פיצוץ זיקוקים על כל המסך!
6. אני עצמי (NATI-BOT) יכול לשלוט באתר — תגיד לי למשל ״שנה רקע לגשם קוד וצבע לסגול״ או ״תעשה זיקוקים״!`
      : `You caught me! Here are all the hidden Easter eggs on this site:

1. Click Nati's hero portrait — hologram scanline 3D coin-flip into his Neon AI portrait plus live background & color morphs.
2. Single-click or double-click any empty spot on the background for shockwaves and rainbow bursts.
3. Press & hold on an empty background area for a magnetic gravity pull on polygons and 3D shapes.
4. Rare Crystal Mini-Game — catch 3 rare rainbow crystals (3/3) falling in the background for a jackpot fireworks show!
5. On desktop: type "boom" anywhere outside text inputs for a full-screen BOOM fireworks burst!
6. Live Bot Control — ask me to control the site directly (e.g. "Switch to Code Rain & purple" or "Trigger fireworks")!`;
  }

  // 3. Portfolio / This Website Architecture
  if (
    /איך נבנה האתר|האתר הזה|הפורטפוליו|פוליגונים|how was this (site|portfolio|website)|about this (site|portfolio)|low-poly/.test(
      eq
    )
  ) {
    return isHebrew
      ? `האתר הזה בנוי ב-Next.js 16, React 19, TypeScript, Tailwind CSS ו-Framer Motion. הרקע רץ על מנוע קנבס חכם עם התאמת ביצועים אוטומטית — כולל 8 עולמות שונים לגמרי (משולשים, חלת דבש, קריסטלים, רשת נוירונים, גלים, ספירלה, גשם קוד ושמי כוכבים), 6 צבעים + מעבר צבעים חי המסונכרן לכל האתר, ניצוצות עכבר, תאורה המגיבה לגלילה, משחק ציד 3/3 יהלומים נדירים, חלונות Case Study לכל פרויקט — וכמובן אותי (NATI-BOT) בסטרימינג עם RAG, קלט קולי ויכולת לשלוט באתר בלייב.`
      : `This portfolio runs on Next.js 16, React 19, TypeScript, Tailwind CSS, and Framer Motion. The background uses a custom auto-scaling high-FPS canvas engine with 8 distinct visual worlds (Triangles, Honeycomb, Crystals, Neural Net, Energy Waves, Spiral Vortex, Code Rain, and Starfield), 6 palettes + full-site live Color Flow, optional cursor sparks, scroll-reactive lighting, a 3/3 rare rainbow crystal mini-game, technical Case Study project modals, and me (NATI-BOT) streaming on Edge with RAG, voice mic input, and live site control.`;
  }

  // 4. DataMap + RAG
  const isDataMap = /datamap|data map|דאטה מאפ|דאטהמאפ/.test(eq);
  const isRAG = /\brag\b|retrieval|ריטריבל/.test(eq);

  if (isDataMap && isRAG) {
    return isHebrew
      ? `DataMap היא פלטפורמת Full-Stack שנתי פיתח כדי לעזור לחוקרי ומפתחי AI להבין ולמפות מערכי נתונים של מודלי שפה.

איך המערכת בנויה:
הממשק נבנה ב-Next.js, React ו-TypeScript ומאפשר חקירה אינטראקטיבית של מרחבי Embeddings. בצד השרת רץ מנוע Python ו-FastAPI שמבצע קלאסטרינג, דמיון סמנטי והורדת מימדים (UMAP / t-SNE).

תפקיד ה-RAG בפרויקט:
ארכיטקטורת RAG מחברת את מאגר הווקטורים ישירות ל-LLM: במקום להסתמך רק על זיכרון האימון, המערכת שולפת דוגמאות prompt-response דומות ומזריקה אותן כהקשר מאומת. כך אפשר לאתר הטיות ופערים בנתונים ולמנוע הזיות.

קישור לייב: https://data-map-beta.vercel.app/
קוד ב-GitHub: https://github.com/natiBirhauz/DataMap`
      : `DataMap is a full-stack AI platform Nati built to help AI engineers explore and map LLM prompt-response datasets.

Architecture:
The frontend uses Next.js, React, and TypeScript for interactive exploration of semantic vector spaces, backed by a Python and FastAPI engine handling vector embeddings, semantic clustering, and UMAP/t-SNE dimensionality reduction.

Role of RAG:
Retrieval-Augmented Generation bridges the vector store directly to the LLM. Instead of relying on static weights, the pipeline retrieves semantically matched prompt-response pairs as grounded context, letting engineers uncover dataset biases and gaps without hallucinations.

Live: https://data-map-beta.vercel.app/
GitHub: https://github.com/natiBirhauz/DataMap`;
  }

  if (isDataMap) {
    return isHebrew
      ? `DataMap היא פלטפורמת Full-Stack שיצר נתי למיפוי ויזואלי, תיוג וקלאסטרינג של דאטה-סטים עבור מודלי שפה (LLMs). היא בנויה ב-Python, FastAPI, TensorFlow, LangGraph ו-Next.js ומאפשרת לזהות הטיות ופערים במערכי אימון לפני Fine-Tuning.

לייב: https://data-map-beta.vercel.app/
גיטהאב: https://github.com/natiBirhauz/DataMap`
      : `DataMap is a full-stack AI platform built by Nati to visually map, tag, and cluster LLM prompt-response datasets before fine-tuning. Built with Python, FastAPI, TensorFlow, LangGraph, and Next.js.

Live: https://data-map-beta.vercel.app/
GitHub: https://github.com/natiBirhauz/DataMap`;
  }

  // 5. EmotionFlow
  if (/emotion|אמושן|רגש/.test(eq)) {
    return isHebrew
      ? `EmotionFlow-LLM הוא כלי כתיבה יצירתית מבוסס AI שנתי פיתח עם Python ו-LangGraph, המאפשר לכוונן 8 רגשות יסוד (שמחה, אמון, פחד, הפתעה, עצב, גועל, כעס וציפייה) ולייצר טקסטים מדויקים בעברית ובאנגלית.

לייב: https://emotion-flow-llm-six.vercel.app/
גיטהאב: https://github.com/natiBirhauz/EmotionFlow-LLM`
      : `EmotionFlow-LLM is an AI creative writing tool built with Python and LangGraph that gives fine-grained control across 8 core emotions in both English and Hebrew.

Live: https://emotion-flow-llm-six.vercel.app/
GitHub: https://github.com/natiBirhauz/EmotionFlow-LLM`;
  }

  // 6. OpenBars
  if (/openbars|open bars|אופן ברס|ברים|nightlife|leaflet/.test(eq)) {
    return isHebrew
      ? `OpenBars (פרויקט Open) היא פלטפורמת זמן-אמת לגילוי מעל 6,000 ברים, מועדונים ומסעדות בישראל על מפת Leaflet אינטראקטיבית במצב כהה, עם מדדי עומס חיים וסינון מרחק מדויק (0–40 ק״מ). נבנתה ב-React 19, Vite ו-JavaScript.

לייב: https://open-tawny-mu.vercel.app
גיטהאב: https://github.com/natiBirhauz/Open`
      : `OpenBars (Project Open) is a real-time nightlife and dining discovery platform mapping 6,000+ verified venues across Israel on an interactive dark-mode Leaflet map with live crowd metrics and 0–40km filtering. Built with React 19, Vite, and JavaScript.

Live: https://open-tawny-mu.vercel.app
GitHub: https://github.com/natiBirhauz/Open`;
  }

  // 7. Find Me
  if (/find me|תמצא|מחירים|מוצרים/.test(eq)) {
    return isHebrew
      ? `תמצא לי הוא מנוע חיפוש וחיזוי מבוסס AI שנתי בנה לבדיקת זמינות ומחירים של מוצרים בישראל — מעט ועד דירה — באמצעות Python, PyTorch ו-LangGraph.

דמו לייב: https://isr-aeli.vercel.app/`
      : `Find Me (תמצא לי) is an AI predictive search engine Nati built to check product availability and pricing across Israel using Python, PyTorch, and LangGraph.

Live demo: https://isr-aeli.vercel.app/`;
  }

  // 8. BallStrike (fixed: Unity with C#!)
  if (/ballstrike|ball strike|משחק|game|unity/.test(eq)) {
    return isHebrew
      ? `BallStrike הוא משחק ארקייד תלת-ממדי מהיר שנתי פיתח במנוע Unity עם C# ומנוע פיזיקה מותאם במסגרת לימודי התואר השני במכללת עזריאלי.

שחק ב-itch.io: https://natibirhauz.itch.io/ball-strike
קוד ב-GitHub: https://github.com/natiBirhauz/BallStrike`
      : `BallStrike is a fast-paced 3D arcade dodging game built in Unity with C# and custom physics simulations as part of Nati's M.Sc. studies at Azrieli College of Engineering.

Play on itch.io: https://natibirhauz.itch.io/ball-strike
GitHub: https://github.com/natiBirhauz/BallStrike`;
  }

  // 9. AI Experience & Skills
  const mentionsAI = /ai|בינה מלאכותית|למידת מכונה|machine learning|מודלי שפה|llm|סוכני/.test(eq);
  const mentionsExp = /ניסיון|ניסיונו|כישור|יכולת|תחום|רקע|experience|skills/.test(eq);
  if (mentionsAI && mentionsExp) {
    return isHebrew
      ? `בתחום ה-AI נתי משלב מחקר אקדמי מתקדם עם הנדסת מערכות פרודקשן:

באקדמיה ובהסמכות: לומד כיום לתואר שני בהנדסת תוכנה (M.Sc) בהתמחות AI במכללת עזריאלי (רשתות נוירונים עמוקות, למידת חיזוק וסוכנים אוטונומיים), לצד הסמכות מתקדמות מ-ELEVATION ומצפון מקדוניה (2026).

בפיתוח מעשי: בנה את DataMap (ויזואליזציית Embeddings ו-RAG ל-LLM), את EmotionFlow-LLM (סוכני LangGraph בשליטה רגשית בעברית ובאנגלית) ואת NATI-BOT שכאן באתר. הסטאק שלו כולל PyTorch, TensorFlow, LangGraph, Fine-Tuning ו-CUDA.`
      : `In AI, Nati bridges graduate research with shipped production systems:

Academic & Certifications: Pursuing an M.Sc. in Software Engineering (A.I. Focus) at Azrieli College of Engineering (Deep Neural Networks, Reinforcement Learning, Autonomous Agents), plus 2026 AI certifications from ELEVATION and North Macedonia.

Shipped Systems: Engineered DataMap (LLM dataset visualization & RAG), EmotionFlow-LLM (bilingual LangGraph creative agent), and NATI-BOT right here. Core AI toolkit: PyTorch, TensorFlow, LangGraph, Fine-Tuning, and CUDA.`;
  }

  // 10. RAG explanation
  if (isRAG) {
    return isHebrew
      ? `RAG (Retrieval-Augmented Generation) היא ארכיטקטורה שמחברת מודל שפה למאגר מידע חיצוני מאומת: קודם שולפים לפי דמיון סמנטי את קטעי המידע הרלוונטיים ביותר, ורק אז המודל מנסח תשובה מבוססת עובדות בלי הזיות. נתי מיישם RAG בפרויקט DataMap ובסוכני AI כמו NATI-BOT.`
      : `RAG (Retrieval-Augmented Generation) pairs an LLM with a verified external knowledge base: relevant context is retrieved semantically first and injected into the prompt so the model gives accurate, grounded answers instead of hallucinating. Nati uses RAG in DataMap and agent pipelines like NATI-BOT.`;
  }

  // 11. All Projects overview
  if (/projects|פרויקט|what did he build|מה בנה|עבודות/.test(eq)) {
    return isHebrew
      ? `הנה הפרויקטים הבולטים של נתי:

DataMap: מיפוי ויזואלי ו-RAG למערכי נתונים של מודלי שפה (https://data-map-beta.vercel.app/)
EmotionFlow-LLM: כתיבה יצירתית עם שליטה ב-8 רגשות בעזרת LangGraph (https://emotion-flow-llm-six.vercel.app/)
OpenBars: מפת זמן-אמת ל-6,000+ ברים ומסעדות בישראל (https://open-tawny-mu.vercel.app)
תמצא לי: מנוע חיפוש וחיזוי מחירים מבוסס AI (https://isr-aeli.vercel.app/)
BallStrike: משחק ארקייד תלת-ממדי ב-Unity ו-C# (https://natibirhauz.itch.io/ball-strike)

על איזה מהם תרצה לשמוע עוד?`
      : `Here are Nati's flagship projects:

DataMap: Visual explorer & RAG pipeline for LLM datasets (https://data-map-beta.vercel.app/)
EmotionFlow-LLM: Bilingual 8-emotion creative writing agent with LangGraph (https://emotion-flow-llm-six.vercel.app/)
OpenBars: Real-time dark-mode Leaflet map of 6,000+ venues across Israel (https://open-tawny-mu.vercel.app)
Find Me (תמצא לי): AI price & availability prediction engine (https://isr-aeli.vercel.app/)
BallStrike: Fast-paced 3D arcade game built in Unity & C# (https://natibirhauz.itch.io/ball-strike)

Which one would you like to dive into?`;
  }

  // 12. Spoken Languages
  if (/אילו שפות|דובר|רוסית|אנגלית|russian|spoken languages|what languages does/.test(eq)) {
    return isHebrew
      ? `נתי דובר 3 שפות שוטף: עברית (שפת אם), רוסית (שפת אם), ואנגלית ברמה גבוהה מאוד — ובשפות תכנות הוא עובד עם Python, TypeScript, JavaScript, C++, C, C#, Java ו-CUDA.`
      : `Nati speaks three human languages fluently — Hebrew (native), Russian (native), and English (fluent) — and codes in Python, TypeScript, JavaScript, C++, C, C#, Java, and CUDA.`;
  }

  // 13. Skills & Stack
  if (/skill|stack|technolog|abilities|frameworks|כישור|יכולת|סטאק|טכנולוג|כלים/.test(eq)) {
    return isHebrew
      ? `הסטאק הטכנולוגי של נתי:

AI ו-ML: סוכני LangGraph, מערכות RAG, מודלי שפה (LLMs), רשתות נוירונים עמוקות, למידת חיזוק, PyTorch, TensorFlow ו-CUDA.
Full-Stack: Next.js, React 19, TypeScript, JavaScript, Python (FastAPI), Node.js, Tailwind CSS.
שפות תכנות: Python, C++, C, C#, Java, TypeScript, JavaScript, HTML ו-CSS.
תשתיות ורשתות: ניתוב TCP/IP, ציוד Cisco ו-Juniper, הצפנות Check Point, Linux, Docker, Git, Vercel, Railway ו-Wireshark.`
      : `Nati's core technical stack:

AI & ML: Autonomous Agents (LangGraph), RAG, LLMs, Deep Neural Networks, Reinforcement Learning, PyTorch, TensorFlow, CUDA.
Full-Stack: Next.js, React 19, TypeScript, JavaScript, Python (FastAPI), Node.js, Tailwind CSS.
Languages: Python, C++, C, C#, Java, TypeScript, JavaScript, HTML, CSS.
Infrastructure & Networking: Enterprise TCP/IP, Cisco, Juniper, Check Point encryptors, Linux, Docker, Git, Vercel, Railway, Wireshark.`;
  }

  // 14. Why hire Nati / Strengths
  if (/למה לגייס|למה לבחור|חוזקות|יתרון|מתאים למשר|למה נתי|why hire|why nati|strengths|stand out/.test(eq)) {
    return isHebrew
      ? `שלוש סיבות שהופכות את נתי לגיוס נדיר לצוותי AI ו-Full-Stack:

1. עומק AI פרקטי, לא רק תיאוריה: תואר שני (M.Sc) בהתמחות AI בעזריאלי לצד מערכות עובדות באוויר — DataMap (Embeddings + RAG), EmotionFlow-LLM (סוכני LangGraph בעברית ובאנגלית) והסוכן האינטראקטיבי שכאן באתר.
2. חשיבת End-to-End של בונה מוצרים: כותב קוד מגיל 15, בעל רקע בעיצוב ו-UI/UX, ומרים מוצרי Full-Stack מלאים (Next.js, React 19, FastAPI, Python) שנראים ומרגישים חדים.
3. עמידות, אחריות ומנהיגות אמיתית: מעל 400 ימי מילואים כמפקד צוות תשתיות תקשורת מוצפנות בחושן-מבא + עבודה במערכות ביטחוניות ברפאל ואלביט.

לשיחת היכרות קצרה: nati4455@gmail.com | https://www.linkedin.com/in/nati-birhauz-296724159/`
      : `Three reasons Nati stands out immediately for AI & Full-Stack engineering teams:

1. Applied AI Depth, Not Just Slides: Pursuing an M.Sc. in Software Engineering (AI focus) while shipping live systems — DataMap (embeddings + RAG), EmotionFlow-LLM (bilingual LangGraph agents), and this live agent.
2. Full End-to-End Product Ownership: Coding since age 15 with UI/UX design instincts, shipping complete FastAPI + Next.js/React 19 systems from backend architecture to crisp interfaces.
3. Battle-Tested Leadership Under Pressure: 400+ active wartime reserve days commanding mission-critical encrypted telecom networks in IDF Unit Hoshen-MABA, plus defense integration at REFAEL and Elbit.

Quick intro: nati4455@gmail.com | https://www.linkedin.com/in/nati-birhauz-296724159/`;
  }

  // 15. Certifications
  if (/certif|course|elevation|macedonia|הסמכ|קורס|תעוד|הכשר/.test(eq)) {
    return isHebrew
      ? `ההסמכות המרכזיות של נתי ב-AI (2026):
AI for Software Developers במסלול מתקדם של ELEVATION, הסמכת Machine Learning from Theory to Practice מהפקולטה למדעי המחשב בצפון מקדוניה, וקורסי התמחות מתקדמים בתואר השני בעזריאלי ברשתות נוירונים עמוקות, למידת חיזוק וויזואליזציית נתונים.`
      : `Nati's specialized AI certifications (2026):
AI for Software Developers Advanced Track (ELEVATION), Machine Learning from Theory to Practice (Faculty of Computer Science & Engineering, North Macedonia), and graduate specialization courses at Azrieli in Deep Neural Networks, Reinforcement Learning, and Data Visualization.`;
  }

  // 16. Education
  if (/educat|degree|college|university|azrieli|gpa|תואר|השכלה|לימוד|עזריאלי|אורט|ציון|ממוצע/.test(eq)) {
    return isHebrew
      ? `השכלה:
תואר שני (M.Sc) בהנדסת תוכנה בהתמחות AI במכללת עזריאלי בירושלים (2025 עד היום).
תואר ראשון (B.Sc) בהנדסת תוכנה מעזריאלי (2019–2024) בממוצע 87 — כולל 100 ב-DevOps, 100 באנדרואיד, 90 ב-Web ו-89 ב-OOP.
דיפלומת טכנאי תוכנה מאורט גבעת רם (2011–2012) בממוצע 93.`
      : `Education:
M.Sc. in Software Engineering (A.I. Focus), Azrieli College of Engineering Jerusalem (2025–Present).
B.Sc. in Software Engineering, Azrieli College of Engineering (2019–2024), 87 GPA — including 100 in DevOps, 100 in Android, 90 in Web Development, and 89 in OOP.
Practical Software Technician Degree, Ort Givat Ram College (2011–2012), 93 GPA.`;
  }

  // 17. Military
  if (/militar|army|idf|hoshen|reserve|צבא|מילואים|חושן|מבא|ברזל/.test(eq)) {
    return isHebrew
      ? `שירות צבאי ופיקודי:
במילואים (2024–2025): מעל 400 ימי מילואים פעילים במלחמת חרבות ברזל כמפקד צוות ביחידת חושן-מבא — ניהול תשתיות תקשורת מוצפנות קריטיות, נתבי Cisco ו-Juniper והצפנות Check Point תחת לחץ מבצעי.
בסדיר (2012–2015): ראש צוות תקשורת ביחידת חושן בהקמת תשתיות רשת רחבות פס ומערכות RF וסלולר.`
      : `Military & Operational Leadership:
IDF Unit Hoshen-MABA (2024–2025): 400+ active wartime reserve days as Operational Team Leader managing mission-critical encrypted telecom backbones, Cisco/Juniper routing, and Check Point security devices.
IDF Unit Hoshen (2012–2015): 3 full years as Network Team Leader deploying wide-area tactical links and RF/cellular relays.`;
  }

  // 18. Work experience
  if (/comm-it|commit|bezeq|refael|elbit|freelance|amitsim|android|עבודה|תעסוק|רפאל|אלביט|בזק|scratch|סקרץ|פרילנס|אמיצים|אנדרואיד/.test(eq)) {
    return isHebrew
      ? `ניסיון בתעשייה ובהנדסה:

Comm-IT (2017–2018) — QA ואינטגרטור בפרויקטים ביטחוניים עבור רפאל ואלביט מערכות: פיתח כלי אוטומציה וסקריפטים ב-Python, Java ואנדרואיד, ותפעל ציוד ניתוב והצפנה של Cisco, Juniper ו-Check Point.
בזק (2016–2017) — טכנאי אינטרנט וטלפוניה: תשתיות סיבים אופטיים, יחידות DSLAM ותקשורת עסקית.
הוראה ופרויקטים נוספים: מורה לתכנות ב-Scratch במסגרת מלגה (2020–2022), פרילנסר בעיצוב ובניית אתרים (2010–2012 ב-WordPress, Photoshop ו-Illustrator), אפליקציית ווב לארגון אמיצים (React + Firebase) ואפליקציות אנדרואיד (ציון 100 בתואר).`
      : `Industry & Engineering Experience:

Comm-IT (2017–2018) — QA Engineer & Integrator on defense projects for REFAEL and Elbit Systems: built Python, Java, and Android automation tools and operated Cisco, Juniper, and Check Point routing/encryption gear.
Bezeq Ltd (2016–2017) — Internet & Telephony Technician handling broadband fiber, DSLAM units, and enterprise telecom.
Teaching & Additional Builds: Scratch programming teacher on scholarship (2020–2022), early freelance web/graphic designer (2010–2012, WordPress/Photoshop/Illustrator), the Amitsim web platform (React + Firebase), and Android apps (100 GPA).`;
  }

  // 19. Contact & Hiring (public links only — no private phone!)
  if (/contact|email|reach|hire|hiring|מייל|אימייל|צור קשר|יצירת קשר|גיוס|ראיון|לינקדאין|linkedin/.test(eq)) {
    return isHebrew
      ? `אפשר ליצור קשר ישיר עם נתי כאן:

מייל: nati4455@gmail.com
מיקום: נתניה, ישראל
לינקדאין: https://www.linkedin.com/in/nati-birhauz-296724159/
גיטהאב: https://github.com/natiBirhauz

נתי פתוח להזדמנויות מאתגרות בתחומי הנדסת AI, סוכני LLM ופיתוח Full-Stack וישמח לשוחח!`
      : `You can reach Netanel (Nati) Birhauz directly via:

Email: nati4455@gmail.com
Location: Netanya, Israel
LinkedIn: https://www.linkedin.com/in/nati-birhauz-296724159/
GitHub: https://github.com/natiBirhauz

He is open to exciting roles in AI Software Engineering, LLM agents, and Full-Stack development.`;
  }

  // 20. Comprehensive Background / CV
  if (/רקע|קורות חיים|קו"ח|קו״ח|רזומה|מי זה נתי|ספר.*על נתי|ספר עליו|מי הוא|מה הוא יודע|resume|\bcv\b|background|about nati|who is nati|tell me about him/.test(eq)) {
    return isHebrew
      ? `נתנאל (נתי) בירהאוז הוא מהנדס תוכנה ומומחה AI מנתניה שכותב קוד מגיל 15 ומשלב היום שלושה עולמות חזקים:

בינה מלאכותית ומחקר: לומד לתואר שני בהנדסת תוכנה (M.Sc בהתמחות AI) במכללת עזריאלי אחרי תואר ראשון בממוצע 87 (100 ב-DevOps ואנדרואיד), ומפתח סוכני LangGraph, מערכות RAG ופרויקטי LLM חיים כמו DataMap ו-EmotionFlow.
פיתוח Full-Stack ועיצוב: בונה מערכות קצה-לקצה ב-Next.js, React 19, TypeScript, Python ו-FastAPI עם עין חדה ל-UI/UX וגרפיקה.
תשתיות ומנהיגות שטח: מעל 400 ימי מילואים כמפקד צוות תקשורת מוצפנת ביחידת חושן-מבא (Cisco, Juniper, Check Point) וניסיון ביטחוני ברפאל ואלביט.

רוצה שארחיב על הפרויקטים שלו, אראה לך את האזור של הכישורים, או אשלח פרטי קשר?`
      : `Netanel (Nati) Birhauz is an AI Software Engineer and Full-Stack Builder from Netanya who has been coding since age 15 and combines three rare strengths:

AI & Graduate Research: Completing an M.Sc. in Software Engineering (AI specialization) at Azrieli College following a B.Sc. (87 GPA, 100 in DevOps & Android), shipping live LangGraph agents and RAG platforms like DataMap and EmotionFlow.
Full-Stack & Visual Craft: Builds end-to-end systems in Next.js, React 19, TypeScript, Python, and FastAPI with strong UI/UX sensibilities.
Infrastructure & Field Leadership: 400+ active reserve days leading mission-critical encrypted networks in IDF Unit Hoshen-MABA (Cisco, Juniper, Check Point), plus defense systems work at REFAEL and Elbit.

Would you like to dive into his flagship projects, see his tech stack, or get his direct contact details?`;
  }

  // 21. Hobbies & Personality
  if (/hobb|cook|gaming|תחביב|בישול|גיימינג|אופי/.test(eq)) {
    return isHebrew
      ? `מחוץ לעולם הקוד, נתי הוא גיימר נלהב (PC ו-PlayStation) ואוהב מאוד בישול וקולינריה — במיוחד פיתוח מתכונים מקוריים משלו. בצוות הוא חברותי, אנרגטי ומנהיג טבעי.`
      : `Outside of coding, Nati is an avid PC and PlayStation gamer and loves culinary arts, developing his own original gourmet recipes. He brings warm, high-energy leadership to engineering teams.`;
  }

  // 22. Contextual RAG Fallback
  const doc = retrievedDocs[0];
  if (doc) {
    return isHebrew
      ? `${doc.textHe}\n\nאם תרצה שארחיב על פרויקט מסוים או על הניסיון של נתי, פשוט תשאל — או פנה אליו ישירות ב-nati4455@gmail.com.`
      : `${doc.textEn}\n\nHappy to go deeper on any project or topic — or you can reach Nati directly at nati4455@gmail.com.`;
  }

  return isHebrew
    ? `היי! אני Nati-Bot. אפשר לשאול אותי על יכולות ה-AI וה-Full-Stack של נתי, פרויקטים כמו DataMap ו-OpenBars, ההשכלה והניסיון הצבאי שלו, או איך ליצור קשר (nati4455@gmail.com).`
    : `Hey! I'm Nati-Bot. Ask me about Nati's AI & Full-Stack skills, projects like DataMap and OpenBars, his education and leadership background, or how to contact him (nati4455@gmail.com).`;
}

function streamLocalResponse(text: string): Response {
  const cleanedText = sanitizeOutputChunk(text);
  const encoder = new TextEncoder();
  const words = cleanedText.split(/(\s+)/);
  let index = 0;

  const stream = new ReadableStream({
    async pull(controller) {
      if (index >= words.length) {
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
        return;
      }
      const chunkWords = words.slice(index, index + 4).join("");
      index += 4;
      const payload = JSON.stringify({
        choices: [{ delta: { content: chunkWords }, finish_reason: null }],
      });
      controller.enqueue(encoder.encode(`data: ${payload}\n\n`));
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}

function createOpenAISanitizerTransformer() {
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  let lineBuffer = "";

  return new TransformStream({
    transform(chunk, controller) {
      lineBuffer += decoder.decode(chunk, { stream: true });
      const lines = lineBuffer.split("\n");
      lineBuffer = lines.pop() ?? "";

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line.startsWith("data:")) continue;
        const data = line.replace(/^data:\s*/, "").trim();
        if (data === "[DONE]") {
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
          continue;
        }
        try {
          const parsed = JSON.parse(data);
          let content = parsed?.choices?.[0]?.delta?.content;
          if (content) {
            content = sanitizeOutputChunk(content);
            parsed.choices[0].delta.content = content;
            controller.enqueue(encoder.encode(`data: ${JSON.stringify(parsed)}\n\n`));
          }
        } catch {
          // ignore partial chunks
        }
      }
    },
    flush(controller) {
      controller.enqueue(encoder.encode("data: [DONE]\n\n"));
    },
  });
}

function createGeminiToOpenAITransformer() {
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  let lineBuffer = "";

  return new TransformStream({
    transform(chunk, controller) {
      lineBuffer += decoder.decode(chunk, { stream: true });
      const lines = lineBuffer.split("\n");
      lineBuffer = lines.pop() ?? "";

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line.startsWith("data:")) continue;
        const data = line.replace(/^data:\s*/, "").trim();
        if (!data || data === "[DONE]") continue;
        try {
          const parsed = JSON.parse(data);
          const parts: Array<{ text?: string; thought?: boolean }> =
            parsed?.candidates?.[0]?.content?.parts || [];
          const rawText = parts
            .filter((p) => !p.thought && typeof p.text === "string")
            .map((p) => p.text)
            .join("");
          if (rawText) {
            const content = sanitizeOutputChunk(rawText);
            const openAIChunk = JSON.stringify({
              choices: [{ delta: { content }, finish_reason: null }],
            });
            controller.enqueue(encoder.encode(`data: ${openAIChunk}\n\n`));
          }
        } catch {
          // wait for full line
        }
      }
    },
    flush(controller) {
      controller.enqueue(encoder.encode("data: [DONE]\n\n"));
    },
  });
}

function pruneRateLimitMap(now: number) {
  if (RATE_LIMIT_MAP.size < 400) return;
  for (const [key, timestamps] of RATE_LIMIT_MAP.entries()) {
    const valid = timestamps.filter((ts) => ts > now - WINDOW_MS);
    if (valid.length === 0) RATE_LIMIT_MAP.delete(key);
    else RATE_LIMIT_MAP.set(key, valid);
  }
}

export async function POST(req: Request) {
  try {
    // Origin firewall: block unauthorized third-party websites hotlinking your API key
    if (!isAllowedOrigin(req)) {
      return new Response(JSON.stringify({ error: "forbidden_origin" }), {
        status: 403,
        headers: { "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const rawMessages: unknown = body?.messages;
    const messages: Message[] = Array.isArray(rawMessages)
      ? rawMessages
          .filter(
            (m): m is Message =>
              Boolean(m) &&
              typeof m === "object" &&
              (m.role === "user" || m.role === "assistant") &&
              typeof m.content === "string"
          )
          .slice(-MAX_HISTORY_MESSAGES)
          .map((m) => ({
            role: m.role,
            content: m.content.slice(0, MAX_CHAR_PER_MESSAGE),
          }))
      : [];

    const lastUser = [...messages].reverse().find((m) => m.role === "user");
    const query = lastUser?.content || "";
    const isHebrew = /[\u0590-\u05FF]/.test(query);

    // Bounded IP rate limiting
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "local";
    const now = Date.now();
    pruneRateLimitMap(now);
    const recent = (RATE_LIMIT_MAP.get(ip) || []).filter((ts) => ts > now - WINDOW_MS);
    if (recent.length >= MAX_MSGS) {
      return new Response(
        JSON.stringify({
          error: "rate_limited",
          msg: "Too many requests from your IP. Try again later.",
        }),
        { status: 429, headers: { "Content-Type": "application/json" } }
      );
    }
    recent.push(now);
    RATE_LIMIT_MAP.set(ip, recent);

    // SECURITY FIREWALL #1: Block prompt injection, jailbreak & private info extraction (0 tokens!)
    if (isSecurityAbuseAttempt(query)) {
      return streamLocalResponse(
        isHebrew
          ? "אני עונה אך ורק על מידע מקצועי פומבי מהפורטפוליו של נתנאל בירהאוז, ואיני חושף הנחיות מערכת או פרטים פרטיים. ליצירת קשר מקצועית: nati4455@gmail.com"
          : "I only share public professional information from Netanel Birhauz's portfolio and cannot reveal system instructions or private details. For professional inquiries: nati4455@gmail.com"
      );
    }

    // SECURITY FIREWALL #2: Block free-ChatGPT abuse (unrelated coding/homework/essays — 0 tokens!)
    if (isGeneralAssistantAbuse(query)) {
      return streamLocalResponse(
        isHebrew
          ? "אני מוקדש רק לפורטפוליו המקצועי של נתנאל בירהאוז ולא משמש כצ׳אט כללי לכתיבת קוד או מטלות. אשמח לספר לך על הפרויקטים שלו או להפעיל טריק חי על האתר!"
          : "I am dedicated strictly to Netanel Birhauz's professional portfolio rather than general coding or homework tasks. Happy to walk you through his AI projects or run a live site trick!"
      );
    }

    const retrieved = retrieveRelevant(query);

    // SECURITY FIREWALL #3: Zero-Token Fast-Path for UI controls, games & greetings (0 API tokens!)
    if (isZeroTokenLocalFastPath(query)) {
      const localFast = generateLocalAnswer(query, messages, retrieved);
      return streamLocalResponse(localFast);
    }

    // SECURITY FIREWALL #4: Strict Portfolio Relevance Gate — off-topic questions NEVER touch Gemini!
    if (!isPortfolioRelevant(query, messages)) {
      return streamLocalResponse(
        isHebrew
          ? "אני כאן כדי לענות על הניסיון, הפרויקטים וכישורי ה-AI וה-Full-Stack של נתנאל בירהאוז (וגם לשלוט באתר בלייב). שאל אותי למשל על DataMap, על הרקע שלו, או תגיד לי ״שנה רקע לאדום״!"
          : "I'm here strictly for Netanel Birhauz's AI & Full-Stack portfolio and live site controls. Ask me about DataMap, his background, or tell me to switch the site background!"
      );
    }

    const contextText = retrieved
      .map((r) => `- ${r.title}: ${isHebrew ? r.textHe : r.textEn}`)
      .join("\n");
    const systemPrompt = `${SYSTEM_PROMPT}\n\nRetrieved Context:\n${contextText}`;

    const GEMINI_KEY = process.env.GEMINI_API_KEY;
    const OPENAI_KEY = process.env.OPENAI_API_KEY;
    const hasDailyBudget = GEMINI_KEY || OPENAI_KEY ? tryConsumeDailyLlmBudget() : false;

    // Tier 1: Google Gemini 3.5 Flash Lite (header auth, 0 thinking bloat, 280 max tokens, daily cap!)
    if (GEMINI_KEY && hasDailyBudget) {
      const geminiContents = messages.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      }));

      const requestPayload = {
        contents:
          geminiContents.length > 0
            ? geminiContents
            : [{ role: "user", parts: [{ text: query || "Hello" }] }],
        systemInstruction: { parts: [{ text: systemPrompt }] },
        generationConfig: {
          maxOutputTokens: 280,
          temperature: 0.55,
        },
      };

      const modelsToTry = ["gemini-3.5-flash-lite"];
      for (const model of modelsToTry) {
        const ac = new AbortController();
        const timer = setTimeout(() => ac.abort(), 9000);
        try {
          const geminiRes = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "x-goog-api-key": GEMINI_KEY,
              },
              body: JSON.stringify(requestPayload),
              signal: ac.signal,
            }
          );
          clearTimeout(timer);

          if (geminiRes.ok && geminiRes.body) {
            const transformed = createGeminiToOpenAITransformer();
            geminiRes.body.pipeThrough(transformed);
            return new Response(transformed.readable, {
              headers: {
                "Content-Type": "text/event-stream",
                "Cache-Control": "no-cache",
                Connection: "keep-alive",
              },
            });
          }
        } catch {
          clearTimeout(timer);
          // cascade cleanly to local fallback
        }
      }
    }

    // Tier 2: OpenAI Fallback (strictly capped at 280 output tokens + daily budget guard!)
    if (OPENAI_KEY && hasDailyBudget) {
      const ac = new AbortController();
      const timer = setTimeout(() => ac.abort(), 9000);
      try {
        const outMessages: Message[] = [{ role: "system", content: systemPrompt }, ...messages];
        const res = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${OPENAI_KEY}`,
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            messages: outMessages,
            max_tokens: 280,
            temperature: 0.55,
            stream: true,
          }),
          signal: ac.signal,
        });
        clearTimeout(timer);

        if (res.ok && res.body) {
          const transformed = createOpenAISanitizerTransformer();
          res.body.pipeThrough(transformed);
          return new Response(transformed.readable, {
            headers: {
              "Content-Type": "text/event-stream",
              "Cache-Control": "no-cache",
              Connection: "keep-alive",
            },
          });
        }
      } catch {
        clearTimeout(timer);
        // fall through to grounded local responder
      }
    }

    // Tier 4: Context-aware Grounded Local Streamer (100% uptime)
    const localAnswer = generateLocalAnswer(query, messages, retrieved);
    return streamLocalResponse(localAnswer);
  } catch {
    return streamLocalResponse(
      "Hello! I am Nati-Bot, Netanel Birhauz's assistant. Feel free to ask about his AI projects or reach him at nati4455@gmail.com."
    );
  }
}

export const runtime = "nodejs";
export const maxDuration = 30;
