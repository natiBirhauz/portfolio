"use client";
import { createContext, useContext, useState, useEffect, useCallback } from "react";

type Lang = "he" | "en";
type Translations = typeof he;

const LANG_STORAGE_KEY = "nati_portfolio_lang";

const he = {
  nav: {
    about: "אודות",
    aiBot: "נתי-בוט",
    skills: "כישורים",
    projects: "פרויקטים",
    contact: "צור קשר",
    github: "GitHub",
    linkedin: "LinkedIn",
  },
  hero: {
    title: "נתנאל בירהאוז",
    subtitle: "מהנדס AI ומפתח Full-Stack",
    roles: [
      "מהנדס AI ומפתח Full-Stack",
      "ארכיטקט סוכני LLM ו-RAG",
      "מפקד תשתיות תקשורת ואבטחה",
    ],
    avatarQuips: [
      "היי! נעים להכיר 👋",
      "לחיצה ארוכה על הרקע — חור שחור! 🌌",
      "החלפנו רקע! נסה לחיצה כפולה 💥",
      "תפוס את היהלום הצבעוני! 💎",
      "נסה להקליד boom או לחץ על 🎮",
    ],
  },
  bio: {
    greeting: "היי, אני נתי 👋",
    line1: "בונה מערכות AI חכמות וממשקים חדים מקצה לקצה.",
    line2a: "מתמחה ב",
    line2b: "בינה מלאכותית (LLMs ו-RAG)",
    line2c: "וב",
    line2d: "תשתיות רשת ואבטחה",
    line3a: "כותב קוד מגיל",
    line3b: "15",
    line4a: "לומד לתואר שני (M.Sc) בהנדסת תוכנה",
    line4b: "בהתמחות AI במכללת עזריאלי.",
  },
  aiSection: {
    eyebrow: "סוכן RAG אינטראקטיבי",
    title: "NATI-BOT",
    subtitle:
      "רוצה לחסוך קריאה? שאל את הבוט שלי על הניסיון ב-AI, הפרויקטים, התואר השני — או בקש ממנו לשנות צבע או רקע באתר!",
  },
  skillsSection: {
    eyebrow: "ארכיטקטורה ופיתוח",
    heading: "מה אני עושה",
    intro:
      "משלב מחקר מעמיק בבינה מלאכותית עם יכולת להרים מוצרי Full-Stack מהירים, יציבים ונקיים.",
    prev: "הקודם",
    next: "הבא",
    items: [
      {
        title: "סוכני AI ומודלי שפה",
        body: "בנייה מקצה לקצה של סוכנים אוטונומיים ב-LangGraph, מערכות RAG מדויקות, אימון וכיוונון עדין (Fine-Tuning) של מודלי שפה.",
      },
      {
        title: "פיתוח Full-Stack מודרני",
        body: "ארכיטקטורה של אפליקציות ווב מהירות ב-Next.js, React ו-FastAPI — הפיכת לוגיקת שרת ו-AI מורכבת לחוויית משתמש נקייה.",
      },
      {
        title: "תשתיות רשת ואבטחה",
        body: "ניסיון שטח מעמיק בניתוב TCP/IP, מערכות RF ותקשורת מוצפנת בציוד Cisco, Juniper ו-Check Point מ-400+ ימי פיקוד במילואים.",
      },
      {
        title: "גרפיקה אינטראקטיבית ו-UI/UX",
        body: "עיצוב ובניית ממשקים אינטראקטיביים, מנועי קנבס וויזואליזציית נתונים שעובדים חלק במחשב ובמובייל.",
      },
    ],
  },
  projects: {
    eyebrow: "עבודות נבחרות • באוויר",
    heading: "פרויקטים",
    viewProject: "צפה בלייב",
    caseStudy: "פירוט טכני",
    code: "קוד",
    github: "GitHub",
    play: "שחק ב-itch.io",
    verified: "לייב",
    categories: {
      all: "הכל",
      ai: "AI ו-LLM",
      web: "Full-Stack",
      games: "משחקים",
    },
  },
  projectList: [
    {
      title: "DataMap",
      highlight: "FastAPI • Leaflet • Gemini AI",
      description:
        "ויזואליזטור מפת עולם אינטראקטיבית מונע AI: שואלים כל שאלה גלובלית בשפה טבעית והמערכת מייצרת ומציגה מפת Choropleth צבעונית על OpenStreetMap בזמן אמת.",
      challenge:
        "הפיכת שאלות חופשיות על נתונים עולמיים (תמ״ג לנפש, צריכת קפה, אנרגיה מתחדשת ועוד) למפה מדויקת ומהירה עם כיסוי רחב וזמינות מלאה ללא תלות במפתח בתשלום.",
      architecture:
        "שרת Python + FastAPI המנתב שאילתות בין Gemini/Groq, ממשק World Bank Open Data ומאגר נתונים אוף-ליין, וממשק React + Leaflet עם Tooltips, מקרא דינמי ו-Fallback מלא בצד הלקוח.",
      impact:
        "מאפשר לחקור ולהשוות מגמות גלובליות בין 80+ מדינות תוך שניות בחוויה ויזואלית אינטואיטיבית וחינמית לגמרי.",
    },
    {
      title: "EmotionFlow",
      highlight: "Flask • 8 רגשות • דו-לשוני",
      description:
        "סטודיו כתיבה וניתוח רגשי מונע AI עם שליטה מדויקת ב-8 רגשות היסוד של פלוצ׳יק — לסיפורים, מיילים ופיטצ׳ים בעברית ובאנגלית.",
      challenge:
        "מודלי שפה נוטים לייצר טקסט גנרי בטון אחיד — קשה לשלוט בגוון הרגשי המדויק ולנתח כל משפט בנפרד, במיוחד בשפה העברית.",
      architecture:
        "שרת Python + Flask המתחבר ל-Gemini ו-Groq עם מנוע רגשי מקומי כגיבוי, גלגל פלוצ׳יק אינטראקטיבי בקנבס, צביעת משפטים לפי רגש וגרפי Chart.js.",
      impact:
        "שליטה עקבית ומדויקת באופי הטקסט וניתוח רגשי מיידי בעברית ובאנגלית — אידיאלי לפיטצ׳ים, שיווק וכתיבה יצירתית.",
    },
    {
      title: "תמצא לי",
      highlight: "FastAPI • סריקה חיה • AI",
      description:
        "מנוע חיפוש חכם ללוחות ישראליים בזמן אמת (יד2, מדלן, דרושים, AllJobs וזאפ) עם ניתוח שאילתות בעברית ותובנות שוק מבוססות AI.",
      challenge:
        "מודעות נדל״ן, רכב, דרושים ויד שנייה בישראל מפוזרות בין עשרות אתרים ללא סינון אחיד או סיכום מחירים מהיר.",
      architecture:
        "שרת Python + FastAPI עם מנתח כוונות NLP בעברית, סריקה חיה מול לוחות ישראליים ותמצית שוק חכמה ב-Gemini/Groq, לצד ממשק React 19 + Tailwind CSS.",
      impact:
        "מרכז תוצאות אמיתיות מלוחות מובילים בישראל במקום אחד ומקצר משמעותית את זמן השוואת המחירים והחיפוש.",
    },
    {
      title: "BallStrike",
      highlight: "Unity 3D • C# • תואר שני",
      description:
        "משחק ארקייד תלת-ממדי מהיר עם מנוע פיזיקה מותאם שפותח ב-Unity ו-C# במסגרת לימודי התואר השני בעזריאלי.",
      challenge:
        "יצירת תגובתיות חלקה ב-60FPS, התנגשויות מדויקות וקושי מתגבר שמאתגר שחקנים בלי לפגוע בתחושה ההוגנת.",
      architecture:
        "נבנה ב-Unity 3D עם C#, לוגיקת ספאון דינמית, סימולציית פיזיקה מותאמת ומערכת אפקטים קלילה שמופצת ישירות ב-itch.io.",
      impact:
        "משחק 3D שלם ומהנה המציג שליטה בהנדסת תלת-ממד, לולאות זמן-אמת ו-C#.",
    },
    {
      title: "OpenBars",
      highlight: "6,000+ מקומות • מפה חיה",
      description:
        "מפת זמן-אמת כהה (Leaflet + React 19) לגילוי מעל 6,000 ברים, מועדונים ומסעדות בישראל עם מדדי עומס וסינון מרחק עד 40 ק״מ.",
      challenge:
        "רינדור חלק ומהיר של מעל 6,000 נקודות עניין על מפה אינטראקטיבית בלי תקיעות גם במובייל.",
      architecture:
        "אפליקציית React 19 + Vite + Leaflet עם קלאסטרינג חכם, סינון מרחק מדויק (0–40 ק״מ), חיפוש מהיר ועיצוב Dark Mode ייעודי לבילוי לילי.",
      impact:
        "פלטפורמת גילוי בילויים חיה ומהירה המכסה את כל ישראל בחוויית מובייל ודסקטופ חלקה.",
    },
    {
      title: "Slay the Spire 2 AI",
      highlight: "רשת נוירונים • PyTorch PPO • מוד C#",
      description:
        "בניית רשת נוירונים (Reinforcement Learning) הלומדת מאפס לשחק Slay the Spire 2 על גרסת משחק ספציפית — תוך הרצת עד 14 חלונות משחק במקביל ומעקב חי ב-Spire-ELO.",
      challenge:
        "לגרום לרשת נוירונים ללמוד לשחק משחק קלפים אסטרטגי מורכב (כרגע על Ironclad) ישירות מתוך המשחק האמיתי בלי API רשמי, תוך סינון מוחלט של מהלכים לא-חוקיים.",
      architecture:
        "האימון עובד ב-4 שלבים פשוטים: (1) מוד C# (.NET 9) קורא מהמשחק את מצב הקרב והמהלכים החוקיים; (2) רשת Maskable PPO (201K פרמטרים) בוחרת פעולה; (3) המשחק מבצע ומחזיר תגמול (HP, קומה, ניצחון); (4) המשקלים מתעדכנים במקביל על 4–14 משחקים ומטפסים מ-L0 ל-L5.",
      impact:
        "פרויקט מתפתח עם Roadmap ברור: תמיכה בשאר הגיבורים, למידת בחירת מסלול במפה, סינרגיות חפיסה וטיפוס ב-Ascension 1–20 — כולל מצב Demo מלא ללא צורך במשחק.",
    },
  ],
  contact: {
    eyebrow: "בוא נדבר",
    heading: "איפה למצוא אותי",
    email: "שלח לי מייל",
    copyEmail: "העתק מייל",
    copied: "✓ הועתק!",
  },
  footer: {
    builtWith: "נבנה עם Next.js, TypeScript ומנוע Low-Poly מותאם אישית",
    backToTop: "חזרה למעלה",
  },
};

const en: Translations = {
  nav: {
    about: "About",
    aiBot: "Nati-Bot",
    skills: "Skills",
    projects: "Projects",
    contact: "Contact",
    github: "GitHub",
    linkedin: "LinkedIn",
  },
  hero: {
    title: "Netanel Birhauz",
    subtitle: "AI Software Engineer & Full-Stack Builder",
    roles: [
      "AI Software Engineer & Full-Stack Builder",
      "Autonomous LLM & RAG Architect",
      "Encrypted Network & Telecom Leader",
    ],
    avatarQuips: [
      "Hey! Nice to meet you 👋",
      "Hold the background — Black Hole! 🌌",
      "New background! Try double-click 💥",
      "Catch the rainbow crystal! 💎",
      "Try typing 'boom' or tap 🎮 Arcade!",
    ],
  },
  bio: {
    greeting: "Hi, I'm Nati 👋",
    line1: "Building intelligent AI systems and sharp end-to-end interfaces.",
    line2a: "Focused on",
    line2b: "Artificial Intelligence (LLMs & RAG)",
    line2c: "and",
    line2d: "Network Infrastructure",
    line3a: "Writing software since age",
    line3b: "15",
    line4a: "Pursuing an M.Sc. in Software Engineering",
    line4b: "— A.I. Specialization at Azrieli College.",
  },
  aiSection: {
    eyebrow: "Interactive RAG Agent",
    title: "NATI-BOT",
    subtitle:
      "Want the fast version? Ask my live AI assistant about my projects, AI architecture — or tell it to change the site's colors and background!",
  },
  skillsSection: {
    eyebrow: "Architecture & Engineering",
    heading: "What I Do",
    intro:
      "Bridging deep AI research with fast, clean, production-grade Full-Stack delivery.",
    prev: "Previous",
    next: "Next",
    items: [
      {
        title: "AI Agents & Language Models",
        body: "End-to-end engineering of autonomous LangGraph agents, grounded RAG pipelines, and LLM fine-tuning & deployment.",
      },
      {
        title: "Modern Full-Stack Engineering",
        body: "Architecting responsive Next.js, React, and FastAPI web apps that turn complex backend intelligence into effortless UIs.",
      },
      {
        title: "Network Infrastructure & Security",
        body: "Hands-on TCP/IP routing, RF systems, and encrypted Cisco, Juniper & Check Point networks honed across 400+ wartime reserve leadership days.",
      },
      {
        title: "Interactive Graphics & UI/UX",
        body: "Crafting real-time canvas engines, data visualizations, and crisp interfaces that stay fast on desktop and mobile.",
      },
    ],
  },
  projects: {
    eyebrow: "Selected Work • Live in Production",
    heading: "Projects",
    viewProject: "Live Demo",
    caseStudy: "Case Study",
    code: "Code",
    github: "GitHub",
    play: "Play on itch.io",
    verified: "Live",
    categories: {
      all: "All",
      ai: "AI & LLM",
      web: "Full-Stack",
      games: "Games",
    },
  },
  projectList: [
    {
      title: "DataMap",
      highlight: "FastAPI • Leaflet • Gemini AI",
      description:
        "Interactive AI-powered world choropleth visualizer: ask any global question in plain English and explore color-coded country metrics live on OpenStreetMap.",
      challenge:
        "Turning open-ended global questions (GDP per capita, coffee consumption, renewables) into accurate, fast, zero-downtime interactive maps without requiring paid API keys.",
      architecture:
        "Python + FastAPI backend orchestrating Gemini/Groq LLMs, the World Bank Open Data API, and a curated statistical fallback, paired with a React + Leaflet choropleth UI with hover tooltips.",
      impact:
        "Lets users explore and compare global trends across 80+ countries in seconds with instant client-side resilience.",
    },
    {
      title: "EmotionFlow",
      highlight: "Flask • 8 Emotions • Bilingual",
      description:
        "Bilingual AI creative writing & analysis studio with fine-grained control across Plutchik's 8 core emotions for stories, emails, and pitches in English and Hebrew.",
      challenge:
        "Off-the-shelf LLMs default to a generic tone, making precise emotional calibration and sentence-level feedback difficult — especially in Hebrew.",
      architecture:
        "Python + Flask backend integrating Gemini & Groq with a local emotion engine fallback, interactive Canvas Plutchik Wheel, sentence-level emotion coloring, and Chart.js analytics.",
      impact:
        "Delivers calibrated emotional writing and instant text emotion analysis across English and Hebrew with zero sign-in required.",
    },
    {
      title: "Find Me",
      highlight: "FastAPI • Live Search • AI",
      description:
        "Real-time Israeli marketplace AI search engine aggregating live listings from Yad2, Madlan, Drushim, AllJobs & Zap with Hebrew NLP parsing and market insights.",
      challenge:
        "Real estate, vehicle, job, and secondhand listings in Israel are scattered across dozens of platforms with inconsistent structure and pricing.",
      architecture:
        "Python + FastAPI backend with a rule-based Hebrew intent parser, live marketplace scraping, and Gemini/Groq market summaries, served through a React 19 + Tailwind CSS frontend.",
      impact:
        "Unifies live Israeli classifieds into one fast search bar with instant price range insights and direct listing links.",
    },
    {
      title: "BallStrike",
      highlight: "Unity 3D • C# • M.Sc. Project",
      description:
        "Fast-paced 3D arcade dodging game built in Unity and C# with custom physics simulations for my M.Sc. at Azrieli.",
      challenge:
        "Balancing tight 60FPS physics responsiveness with escalating arcade difficulty that stays fair and addictive.",
      architecture:
        "Built in Unity 3D with C#, custom trajectory physics, dynamic difficulty curves, and lightweight particle shaders published on itch.io.",
      impact:
        "A complete playable 3D game showcasing real-time game loops, physics engineering, and C# architecture.",
    },
    {
      title: "OpenBars",
      highlight: "6,000+ Venues • Live Map",
      description:
        "Dark-mode Leaflet + React 19 radar mapping 6,000+ verified bars, clubs, and restaurants across Israel with live crowd metrics and 0–40km filtering.",
      challenge:
        "Rendering 6,000+ real-time venues smoothly on an interactive map without frame drops on mobile browsers.",
      architecture:
        "React 19 + Vite + Leaflet with spatial clustering, instant 0–40km distance filtering, search, and a night-friendly dark-mode UI.",
      impact:
        "Fast nationwide nightlife & dining discovery platform delivering buttery performance on both desktop and mobile.",
    },
    {
      title: "Slay the Spire 2 AI",
      highlight: "Neural Net • PyTorch PPO • C# Mod",
      description:
        "Training a Reinforcement Learning neural network from scratch to play a specific build of Slay the Spire 2 — running up to 14 parallel game instances with live Spire-ELO telemetry.",
      challenge:
        "Teaching a neural network to master a complex deckbuilding roguelike (starting with Ironclad) directly inside the live Godot game with no official API and strict 111-action legality.",
      architecture:
        "4-stage loop: (1) C# (.NET 9) mod reads live state & legal moves; (2) Maskable PPO net (201K params) picks an action; (3) Game executes & returns HP/floor/win reward; (4) PPO updates weights across 4–14 parallel runs climbing L0→L5 Spire-ELO.",
      impact:
        "Active RL project with a clear Roadmap: multi-hero expansion, learned map pathing, deck/relic synergy embeddings, and Ascension 1–20 climbing — plus a zero-install Demo mode.",
    },
  ],
  contact: {
    eyebrow: "Let's Connect",
    heading: "Where to find me",
    email: "Email me",
    copyEmail: "Copy email",
    copied: "✓ Copied!",
  },
  footer: {
    builtWith: "Built with Next.js, TypeScript & Custom Low-Poly Engine",
    backToTop: "Back to top",
  },
};

const translations = { he, en };

const LangContext = createContext<{
  lang: Lang;
  t: Translations;
  toggle: () => void;
  setLanguage: (next: Lang) => void;
}>({
  lang: "he",
  t: he,
  toggle: () => {},
  setLanguage: () => {},
});

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>("he");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === "he" || saved === "en") {
        setLang(saved);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "he" ? "rtl" : "ltr";
  }, [lang]);

  const setLanguage = useCallback((next: Lang) => {
    setLang(next);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  }, []);

  const toggle = useCallback(() => {
    setLang((prev) => {
      const next: Lang = prev === "he" ? "en" : "he";
      try {
        window.localStorage.setItem(LANG_STORAGE_KEY, next);
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  return (
    <LangContext.Provider value={{ lang, t: translations[lang], toggle, setLanguage }}>
      <div dir={lang === "he" ? "rtl" : "ltr"} lang={lang}>
        {children}
      </div>
    </LangContext.Provider>
  );
}

export const useLang = () => useContext(LangContext);
