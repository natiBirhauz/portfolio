"use client";
import { createContext, useContext, useState, useEffect } from "react";

type Lang = "en" | "he";
type Translations = typeof en;

const LANG_STORAGE_KEY = "nati_portfolio_lang";

const en = {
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
  },
  bio: {
    greeting: "Hi, I'm Nati!",
    line1: "Welcome to my portfolio!",
    line2a: "My main focus is",
    line2b: "AI",
    line2c: "and",
    line2d: "networks",
    line3a: "I've been building software since I was",
    line3b: "15 years old",
    line4a: "M.Sc. Software Engineering",
    line4b: "— specialization in A.I.",
  },
  aiSection: {
    eyebrow: "Neural Assistant • RAG Interface",
    title: "NATI-BOT",
    subtitle:
      "Ask about technical achievements, experience, and system architecture through a live streaming AI assistant.",
  },
  skillsSection: {
    eyebrow: "Engineering & System Architecture",
    heading: "What I Do",
    intro:
      "An analytical Software Engineer specializing in Artificial Intelligence. Sharp, adaptable, and ready to build end-to-end.",
    prev: "Previous",
    next: "Next",
    items: [
      {
        title: "AI Architecture & Model Training",
        body: "End-to-end development of autonomous AI agents and RAG frameworks. Experienced in training, fine-tuning, and deploying Large Language Models.",
      },
      {
        title: "Full-Stack Web Development",
        body: "Architecting responsive, data-rich web applications that turn complex backend intelligence into fast, intuitive user interfaces.",
      },
      {
        title: "Network Infrastructure",
        body: "Deep expertise in TCP/IP network architecture and routing, security protocols, and RF/cellular deployments with Cisco, Juniper, and Check Point.",
      },
      {
        title: "Visual Design & Engineering",
        body: "Crafting interactive visual engineering, graphics engines, and clean UI/UX design for modern web platforms.",
      },
    ],
  },
  projects: {
    eyebrow: "Engineered Solutions • Production Ready",
    heading: "Projects",
    viewProject: "Live Demo",
    code: "Code",
    github: "GitHub",
    play: "Play on itch.io",
    verified: "Live",
    filtering: "Filtering by:",
    clear: "Clear",
  },
  projectList: [
    {
      title: "DataMap",
      description:
        "Map and understand datasets used for large language models. Python + FastAPI backend with a web frontend for uploading, exploring, clustering, and visualizing prompt–response data.",
    },
    {
      title: "EmotionFlow",
      description:
        "AI-powered creative writing with precise emotional control across 8 core emotions. Generate stories, emails, pitches, and posts in both English and Hebrew.",
    },
    {
      title: "Find Me",
      description:
        "An AI search and prediction engine to check product availability and prices across Israel — from a pen to a house.",
    },
    {
      title: "BallStrike",
      description:
        "A fast-paced 3D arcade dodging game built in Unity with C# and custom physics as part of the M.Sc. program at Azrieli College of Engineering.",
    },
    {
      title: "OpenBars",
      description:
        "A real-time nightlife and dining discovery platform mapping 6,000+ verified bars, clubs, pubs, and restaurants across Israel on an interactive dark-mode Leaflet map with live crowd metrics and distance filters.",
    },
  ],
  contact: {
    eyebrow: "Communication & Collaboration",
    heading: "Where to find me",
    email: "Email me",
  },
  skills: {
    heading: "Roles",
    tools: "Tools & Cloud",
    languages: "Languages",
  },
  footer: {
    builtWith: "Built with Next.js, TypeScript & Custom Low-Poly Engine",
    backToTop: "Back to top",
  },
};

const he: Translations = {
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
  },
  bio: {
    greeting: "היי, אני נתי!",
    line1: "ברוכים הבאים לפורטפוליו שלי!",
    line2a: "ההתמחות העיקרית שלי היא",
    line2b: "בינה מלאכותית",
    line2c: "ו",
    line2d: "תשתיות רשת",
    line3a: "אני מפתח תוכנה מגיל",
    line3b: "15",
    line4a: "תואר שני בהנדסת תוכנה",
    line4b: "— התמחות בבינה מלאכותית",
  },
  aiSection: {
    eyebrow: "עוזר נוירוני • ממשק RAG",
    title: "NATI-BOT",
    subtitle:
      "שאל על הישגים טכניים, ניסיון וארכיטקטורת מערכות דרך סוכן AI אינטראקטיבי בסטרימינג חי.",
  },
  skillsSection: {
    eyebrow: "הנדסה וארכיטקטורת מערכות",
    heading: "מה אני עושה",
    intro:
      "מהנדס תוכנה המתמחה בבינה מלאכותית. חד, אנליטי וזריז — מוכן להוביל פיתוח מקצה לקצה.",
    prev: "הקודם",
    next: "הבא",
    items: [
      {
        title: "ארכיטקטורת AI ואימון מודלים",
        body: "פיתוח מקצה לקצה של סוכני AI אוטונומיים ומערכות RAG, כולל אימון, כיוונון עדין (Fine-Tuning) ופריסת מודלי שפה גדולים.",
      },
      {
        title: "פיתוח Full-Stack",
        body: "תכנון ובניית אפליקציות ווב רספונסיביות שמחברות לוגיקת Backend מורכבת לממשקי משתמש חדים ומהירים.",
      },
      {
        title: "תשתיות רשת ואבטחה",
        body: "מומחיות עמוקה בארכיטקטורת רשת וניתוב TCP/IP, פרוטוקולי אבטחה ופריסת מערכות RF וסלולר בציוד Cisco, Juniper ו-Check Point.",
      },
      {
        title: "הנדסה ויזואלית ו-UI/UX",
        body: "פיתוח גרפיקה אינטראקטיבית, מנועי קנבס ועיצוב ממשקי משתמש מתקדמים לפלטפורמות ווב מודרניות.",
      },
    ],
  },
  projects: {
    eyebrow: "פתרונות מהונדסים • מוכנים לפרודקשן",
    heading: "פרויקטים",
    viewProject: "צפה בלייב",
    code: "קוד",
    github: "GitHub",
    play: "שחק ב-itch.io",
    verified: "לייב",
    filtering: "סינון לפי:",
    clear: "נקה",
  },
  projectList: [
    {
      title: "DataMap",
      description:
        "מערכת למיפוי והבנת דאטה-סטים למודלי שפה גדולים. Backend ב-Python ו-FastAPI עם ממשק ווב להעלאה, קלאסטרינג, תיוג והדמיית נתוני פרומפט-תשובה.",
    },
    {
      title: "EmotionFlow",
      description:
        "כתיבה יצירתית מונעת AI עם שליטה מדויקת ב-8 רגשות יסוד. מאפשרת יצירת סיפורים, מיילים, פיטצ׳ים ופוסטים בעברית ובאנגלית.",
    },
    {
      title: "תמצא לי",
      description:
        "מנוע חיפוש וחיזוי מבוסס AI לבדיקת זמינות ומחירים של מוצרים בישראל — מעט ועד דירה.",
    },
    {
      title: "BallStrike",
      description:
        "משחק ארקייד תלת-ממדי מהיר שנבנה ב-Unity עם C# ומנוע פיזיקה מותאם כחלק מלימודי התואר השני במכללת עזריאלי להנדסה.",
    },
    {
      title: "OpenBars",
      description:
        "פלטפורמת זמן-אמת לגילוי מעל 6,000 ברים, מועדונים ומסעדות בישראל על מפת Leaflet כהה עם מדדי עומס חיים, סינון מרחק עד 40 ק״מ ודירוגים.",
    },
  ],
  contact: {
    eyebrow: "יצירת קשר ושיתופי פעולה",
    heading: "איפה למצוא אותי",
    email: "שלח לי מייל",
  },
  skills: {
    heading: "תפקידים",
    tools: "כלים וענן",
    languages: "שפות תכנות",
  },
  footer: {
    builtWith: "נבנה עם Next.js, TypeScript ומנוע Low-Poly מותאם אישית",
    backToTop: "חזרה למעלה",
  },
};

const translations = { en, he };

const LangContext = createContext<{ lang: Lang; t: Translations; toggle: () => void }>({
  lang: "en",
  t: en,
  toggle: () => {},
});

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>("en");

  // Restore preferred language safely after hydration
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === "he" || saved === "en") {
        setLang(saved);
      }
    } catch {
      // localStorage unavailable
    }
  }, []);

  const toggle = () => {
    setLang((prev) => {
      const next: Lang = prev === "en" ? "he" : "en";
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
