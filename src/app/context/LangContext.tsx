"use client";
import { createContext, useContext, useState, useEffect } from "react";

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
    avatarQuips: [
      "היי! נעים להכיר 👋",
      "החזק לחיצה ארוכה על אזור ריק ברקע — כוח משיכה 🧲",
      "החלפנו רקע! לחיצה כפולה על אזור ריק ברקע = פיצוץ צבעוני 💥",
      "תפוס ולחץ על היהלום הצבעוני שנופל ברקע 💎",
      "טיפ סודי: תקליד nati במקלדת ותראה מה קורה ✨",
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
      "רוצה לחסוך קריאה? שאל את הבוט שלי על הניסיון ב-AI, הפרויקטים, התואר השני או הדרך ליצור איתי קשר.",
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
      highlight: "Embeddings • RAG • FastAPI",
      description:
        "פלטפורמת Full-Stack לחוקרי ומפתחי AI למיפוי ויזואלי, קלאסטרינג ותיוג של דאטה-סטים (Prompt–Response) לפני אימון וכיוונון מודלי שפה.",
    },
    {
      title: "EmotionFlow",
      highlight: "LangGraph • 8 רגשות • דו-לשוני",
      description:
        "סטודיו כתיבה יצירתית מונע AI עם שליטה מדויקת ב-8 ממדי רגש — לסיפורים, מיילים ופיטצ׳ים בעברית ובאנגלית.",
    },
    {
      title: "תמצא לי",
      highlight: "PyTorch • חיזוי מחירים",
      description:
        "מנוע חיפוש וחיזוי חכם לבדיקת זמינות ומחירים של כל מוצר בישראל — מעט ועד דירה.",
    },
    {
      title: "BallStrike",
      highlight: "Unity 3D • C# • תואר שני",
      description:
        "משחק ארקייד תלת-ממדי מהיר עם מנוע פיזיקה מותאם שפותח ב-Unity ו-C# במסגרת לימודי התואר השני בעזריאלי.",
    },
    {
      title: "OpenBars",
      highlight: "6,000+ מקומות • מפה חיה",
      description:
        "מפת זמן-אמת כהה (Leaflet + React 19) לגילוי מעל 6,000 ברים, מועדונים ומסעדות בישראל עם מדדי עומס וסינון מרחק עד 40 ק״מ.",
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
    avatarQuips: [
      "Hey! Nice to meet you 👋",
      "Hold down on any empty background spot — gravity pull 🧲",
      "New background! Double-click an empty spot for a color burst 💥",
      "Catch & click the rare rainbow crystal falling behind 💎",
      "Secret tip: type 'nati' on your keyboard and watch ✨",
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
      "Want the fast version? Ask my live AI assistant about my projects, AI architecture, M.Sc. studies, or how to reach me.",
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
      highlight: "Embeddings • RAG • FastAPI",
      description:
        "Full-stack AI platform to visually map, cluster, and tag LLM prompt–response datasets before fine-tuning.",
    },
    {
      title: "EmotionFlow",
      highlight: "LangGraph • 8 Emotions • Bilingual",
      description:
        "AI creative writing studio with fine-grained control across 8 emotional dimensions for stories, pitches, and posts in English and Hebrew.",
    },
    {
      title: "Find Me",
      highlight: "PyTorch • Price Prediction",
      description:
        "AI search and price-prediction engine checking real-time product availability and pricing across Israel — from a pen to a house.",
    },
    {
      title: "BallStrike",
      highlight: "Unity 3D • C# • M.Sc. Project",
      description:
        "Fast-paced 3D arcade dodging game built in Unity and C# with custom physics simulations for my M.Sc. at Azrieli.",
    },
    {
      title: "OpenBars",
      highlight: "6,000+ Venues • Live Map",
      description:
        "Dark-mode Leaflet + React 19 radar mapping 6,000+ verified bars, clubs, and restaurants across Israel with live crowd metrics and 0–40km filtering.",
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

const LangContext = createContext<{ lang: Lang; t: Translations; toggle: () => void }>({
  lang: "he",
  t: he,
  toggle: () => {},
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

  const toggle = () => {
    setLang((prev) => {
      const next: Lang = prev === "he" ? "en" : "he";
      try {
        window.localStorage.setItem(LANG_STORAGE_KEY, next);
      } catch {
        // ignore
      }
      return next;
    });
  };

  return (
    <LangContext.Provider value={{ lang, t: translations[lang], toggle }}>
      <div dir={lang === "he" ? "rtl" : "ltr"} lang={lang}>
        {children}
      </div>
    </LangContext.Provider>
  );
}

export const useLang = () => useContext(LangContext);
