export interface AgentDoc {
  id: string;
  title: string;
  keywords: string[];
  textEn: string;
  textHe: string;
}

export const AGENT_DOCS: AgentDoc[] = [
  {
    id: "bio",
    title: "Identity, Contact and Languages",
    keywords: ["nati", "netanel", "birhauz", "contact", "email", "netanya", "languages", "hebrew", "russian", "english", "נתנאל", "נתי", "בירהאוז", "מייל", "נתניה", "שפות", "קשר"],
    textEn:
      "Netanel (Nati) Birhauz is an AI Software Engineer and Full-Stack Developer based in Netanya, Israel. He is pursuing an M.Sc. in Software Engineering specializing in AI and LLMs, and has been coding since age 15. He speaks Hebrew (native), Russian (native), and English (fluent). Contact: nati4455@gmail.com | LinkedIn: https://www.linkedin.com/in/nati-birhauz-296724159/ | GitHub: https://github.com/natiBirhauz",
    textHe:
      "נתנאל (נתי) בירהאוז הוא מהנדס תוכנה ומומחה AI מנתניה. הוא לומד לתואר שני בהנדסת תוכנה (M.Sc) עם התמחות בבינה מלאכותית ומודלי שפה, ומפתח תוכנה מגיל 15. הוא דובר עברית (שפת אם), רוסית (שפת אם) ואנגלית ברמה גבוהה מאוד. יצירת קשר: nati4455@gmail.com | לינקדאין: https://www.linkedin.com/in/nati-birhauz-296724159/ | גיטהאב: https://github.com/natiBirhauz",
  },
  {
    id: "summary",
    title: "Professional Summary and Why Hire Nati",
    keywords: ["summary", "leadership", "hire", "why", "strengths", "team", "cv", "resume", "background", "רקע", "קורות", "מנהיגות", "גיוס", "חוזקות", "למה"],
    textEn:
      "Nati combines deep hands-on engineering in neural networks, autonomous AI agents (LangGraph), RAG pipelines, and modern Full-Stack applications with proven operational leadership and mission-critical network expertise from IDF Unit Hoshen and Hoshen-MABA.",
    textHe:
      "נתי משלב ניסיון מעשי עמוק בפיתוח רשתות נוירונים, סוכני AI אוטונומיים עם LangGraph, ארכיטקטורות RAG ויישומי Full-Stack מודרניים, יחד עם יכולות הובלת צוותים ותשתיות תקשורת קריטיות שהוכחו כמפקד צוות ביחידת חושן ובמילואים ביחידת חושן-מבא.",
  },
  {
    id: "skills",
    title: "Core Skills and Technology Stack",
    keywords: ["skills", "stack", "tech", "python", "pytorch", "tensorflow", "langgraph", "rag", "llm", "cuda", "react", "nextjs", "typescript", "fastapi", "docker", "cisco", "juniper", "checkpoint", "כישורים", "סטאק", "טכנולוגיות", "כלים", "פייתון"],
    textEn:
      "AI and ML: Deep Neural Networks, LLMs, Autonomous AI Agents (LangGraph), RAG, Reinforcement Learning, Model Fine-Tuning, PyTorch, TensorFlow, CUDA. Programming Languages: Python, C++, C, Java, C#, JavaScript, TypeScript, HTML, CSS. Full-Stack & Cloud: React, Next.js, FastAPI, Node.js, Tailwind CSS, Docker, Linux, Git, Firebase, Vercel, Railway, DevOps. Networking: TCP/IP routing, Cisco, Juniper, Check Point encryptors, RF systems, Wireshark.",
    textHe:
      "בינה מלאכותית: רשתות נוירונים עמוקות, מודלי שפה (LLMs), סוכני AI אוטונומיים עם LangGraph, מערכות RAG, למידת חיזוק (RL), כיוונון מודלים, PyTorch, TensorFlow ו-CUDA. שפות תכנות: Python, C++, C, Java, C#, JavaScript, TypeScript, HTML ו-CSS. Full-Stack וענן: React, Next.js, FastAPI, Node.js, Tailwind CSS, Docker, Linux, Git, Firebase, Vercel, Railway ו-DevOps. רשתות ואבטחה: ניתוב TCP/IP, ציוד Cisco, Juniper, הצפנות Check Point, מערכות RF ו-Wireshark.",
  },
  {
    id: "education",
    title: "Education and Academic Achievements",
    keywords: ["education", "degree", "msc", "bsc", "azrieli", "gpa", "grades", "ort", "study", "תואר", "השכלה", "לימודים", "עזריאלי", "ממוצע", "ציונים", "אורט"],
    textEn:
      "M.Sc. in Software Engineering with AI Specialization at Azrieli College of Engineering Jerusalem (2025 to Present). B.Sc. in Software Engineering from Azrieli College of Engineering (2019 to 2024) with an 87 GPA, including 100 in DevOps, 100 in Android Development, 90 in Web Development, and 89 in OOP. Practical Software Technician Degree from Ort Givat Ram College (2011 to 2012) with a 93 GPA.",
    textHe:
      "תואר שני בהנדסת תוכנה (M.Sc) עם התמחות ב-AI במכללת עזריאלי להנדסה בירושלים (2025 עד היום). תואר ראשון בהנדסת תוכנה (B.Sc) מעזריאלי (2019 עד 2024) בממוצע 87, כולל ציונים של 100 ב-DevOps, 100 בפיתוח אנדרואיד, 90 בפיתוח Web ו-89 בתכנות מונחה עצמים (OOP). דיפלומת טכנאי תוכנה מאורט גבעת רם (2011 עד 2012) בממוצע 93.",
  },
  {
    id: "certifications",
    title: "AI Certifications and Specialized Training",
    keywords: ["certifications", "courses", "elevation", "macedonia", "training", "הסמכות", "קורסים", "הכשרות", "תעודות"],
    textEn:
      "AI for Software Developers Advanced Track from ELEVATION (2026). Machine Learning from Theory to Practice from the Faculty of Computer Science and Engineering, North Macedonia (2026). Graduate specialization courses at Azrieli in Deep Neural Networks, Reinforcement Learning in AI, and Advanced Data Visualization Tools.",
    textHe:
      "קורס מתקדם לפיתוח AI למפתחי תוכנה מ-ELEVATION (2026). הסמכת Machine Learning from Theory to Practice מהפקולטה למדעי המחשב בצפון מקדוניה (2026). קורסי התמחות מתקדמים בעזריאלי ברשתות נוירונים עמוקות, למידת חיזוק (RL) וכלי ויזואליזציית נתונים מתקדמים.",
  },
  {
    id: "military",
    title: "Military Service in IDF Unit Hoshen and Hoshen-MABA",
    keywords: ["military", "army", "idf", "hoshen", "maba", "reserve", "wartime", "network", "צבא", "מילואים", "חושן", "מבא", "פיקוד", "מפקד"],
    textEn:
      "Over 400 active reserve days during wartime as an Operational Team Leader in IDF Unit Hoshen-MABA (Oct 2024 to 2025), managing mission-critical telecom backbones, encrypted Cisco/Juniper routing, Check Point security devices, and tactical field deployments. Previously served 3 full years as Network Team Leader in IDF Unit Hoshen (2012 to 2015).",
    textHe:
      "מעל 400 ימי מילואים פעילים במלחמת חרבות ברזל כמפקד צוות ביחידת חושן-מבא (אוקטובר 2024 עד 2025), בניהול תשתיות תקשורת מוצפנות קריטיות, נתבי Cisco ו-Juniper והצפנות Check Point תחת לחץ מבצעי. בעבר שירת 3 שנים מלאות כראש צוות תקשורת ביחידת חושן (2012 עד 2015).",
  },
  {
    id: "experience-comm-it",
    title: "Work Experience at Comm-IT with REFAEL and Elbit",
    keywords: ["work", "job", "comm-it", "commit", "refael", "elbit", "defense", "qa", "automation", "עבודה", "ניסיון", "רפאל", "אלביט", "ביטחון", "אוטומציה"],
    textEn:
      "QA Engineer and Integrator at Comm-IT (2017 to 2018) working on defense systems projects for REFAEL Ltd and Elbit Systems Ltd. Developed automation tools and scripts in Java, Python, and Android, and operated Cisco, Juniper, and Check Point routing and encryption equipment.",
    textHe:
      "בודק תוכנה (QA) ואינטגרטור ב-Comm-IT (2017–2018) בפרויקטי מערכות ביטחוניות עבור רפאל (REFAEL) ואלביט מערכות (Elbit Systems). פיתח כלי אוטומציה וסקריפטים ב-Python, Java ואנדרואיד, ותפעל ציוד ניתוב והצפנה של Cisco, Juniper ו-Check Point.",
  },
  {
    id: "experience-bezeq-scratch",
    title: "Experience at Bezeq, Teaching Scratch, Freelance Design & Amitsim",
    keywords: ["bezeq", "fiber", "dslam", "scratch", "teacher", "teaching", "freelance", "wordpress", "photoshop", "amitsim", "android", "בזק", "סיבים", "הוראה", "מורה", "סקרץ", "פרילנס", "עיצוב", "אמיצים", "אנדרואיד"],
    textEn:
      "Internet and Telephony Technician at Bezeq Ltd (2016 to 2017), handling broadband fiber infrastructure, DSLAM units, and business communications. Scratch Programming Teacher on scholarship (2020 to 2022), teaching algorithmic thinking to students. Earlier Freelance Web & Graphic Designer (2010 to 2012) building websites and print/digital design with WordPress, Photoshop, and Illustrator. Also built the Amitsim organization web app (React + Firebase) and multiple Android apps (scoring 100 in Android Development).",
    textHe:
      "טכנאי אינטרנט וטלפוניה בבזק (2016–2017) בטיפול בתשתיות סיבים אופטיים, יחידות DSLAM וטלפוניה עסקית. מורה לתכנות ב-Scratch במסגרת מלגה (2020–2022) להוראת יסודות תכנות וחשיבה אלגוריתמית. עוד בגיל צעיר עבד כפרילנסר בעיצוב ובניית אתרים (2010–2012) עם WordPress, Photoshop ו-Illustrator, ובנוסף בנה את אפליקציית הווב לארגון אמיצים (React ו-Firebase) ואפליקציות אנדרואיד (ציון 100 בקורס פיתוח אנדרואיד).",
  },
  {
    id: "datamap",
    title: "Project DataMap",
    keywords: ["datamap", "dataset", "world", "map", "choropleth", "leaflet", "world bank", "דאטה", "מאפ", "מפה", "פרויקט"],
    textEn:
      "DataMap (https://data-map-beta.vercel.app/ | GitHub: https://github.com/natiBirhauz/DataMap) is an interactive AI-powered world choropleth visualizer built with Python, FastAPI, React, Leaflet, Gemini/Groq LLMs, and the World Bank Open Data API. Users ask any global question in plain English and explore color-coded metrics across 80+ countries.",
    textHe:
      "DataMap (לייב: https://data-map-beta.vercel.app/ | גיטהאב: https://github.com/natiBirhauz/DataMap) היא מערכת Full-Stack לויזואליזציה של נתונים עולמיים על מפת Leaflet אינטראקטיבית באמצעות Python, FastAPI, React, מודלי Gemini/Groq וממשק World Bank Open Data.",
  },
  {
    id: "emotionflow",
    title: "Project EmotionFlow-LLM",
    keywords: ["emotionflow", "emotion", "writing", "creative", "plutchik", "flask", "אמושן", "רגש", "כתיבה"],
    textEn:
      "EmotionFlow-LLM (https://emotion-flow-llm-six.vercel.app/ | GitHub: https://github.com/natiBirhauz/EmotionFlow-LLM) is a bilingual AI creative writing and analysis studio built with Python, Flask, Gemini/Groq, Vanilla JS, and Chart.js that gives fine-grained control over Plutchik's 8 core emotions in both English and Hebrew.",
    textHe:
      "EmotionFlow-LLM (לייב: https://emotion-flow-llm-six.vercel.app/ | גיטהאב: https://github.com/natiBirhauz/EmotionFlow-LLM) הוא כלי כתיבה וניתוח רגשי מבוסס AI שנבנה עם Python, Flask, Gemini/Groq ו-Chart.js, המאפשר שליטה מדויקת ב-8 רגשות היסוד של פלוצ׳יק בעברית ובאנגלית.",
  },
  {
    id: "openbars",
    title: "Project OpenBars (Open)",
    keywords: ["openbars", "open", "bars", "map", "leaflet", "nightlife", "restaurants", "ברים", "מפה", "מסעדות", "בילוי"],
    textEn:
      "OpenBars (https://open-tawny-mu.vercel.app | GitHub: https://github.com/natiBirhauz/Open) is a real-time nightlife and dining discovery platform mapping over 6,000 verified venues across Israel on an interactive dark-mode Leaflet map with live crowd metrics and 0–40km distance filtering, built with React 19, Vite, and JavaScript.",
    textHe:
      "OpenBars (לייב: https://open-tawny-mu.vercel.app | גיטהאב: https://github.com/natiBirhauz/Open) היא פלטפורמת זמן-אמת לגילוי מעל 6,000 ברים, מועדונים ומסעדות בישראל על גבי מפת Leaflet אינטראקטיבית במצב כהה, עם מדדי עומס חיים וסינון מרחק (0–40 ק״מ), בנויה ב-React 19, Vite ו-JavaScript.",
  },
  {
    id: "findme-ballstrike",
    title: "Projects Find Me (תמצא לי) and BallStrike",
    keywords: ["find", "tmtza", "price", "ballstrike", "unity", "game", "csharp", "תמצא", "מחירים", "משחק", "יוניטי"],
    textEn:
      "Find Me / תמצא לי (https://isr-aeli.vercel.app/) is a real-time Israeli marketplace AI search engine built with Python, FastAPI, React 19, Tailwind CSS, and Gemini/Groq, aggregating live listings from Yad2, Madlan, Drushim & AllJobs with Hebrew intent parsing. BallStrike (GitHub: https://github.com/natiBirhauz/BallStrike | Play: https://natibirhauz.itch.io/ball-strike) is a fast-paced 3D arcade dodging game built in Unity with C# and custom physics as an M.Sc. project.",
    textHe:
      "תמצא לי (https://isr-aeli.vercel.app/) הוא מנוע חיפוש חכם ללוחות ישראליים בזמן אמת (יד2, מדלן, דרושים ו-AllJobs) שנבנה עם Python, FastAPI, React 19, Tailwind CSS ו-Gemini/Groq. BallStrike (גיטהאב: https://github.com/natiBirhauz/BallStrike | משחק: https://natibirhauz.itch.io/ball-strike) הוא משחק ארקייד תלת-ממדי מהיר שפותח ב-Unity עם C# ומנוע פיזיקה מותאם במסגרת לימודי התואר השני.",
  },
  {
    id: "sts2-ai",
    title: "Project Slay the Spire 2 AI",
    keywords: ["slay", "spire", "sts2", "rl", "reinforcement", "ppo", "mod", "godot", "pytorch", "סליי", "למידת חיזוק", "מוד"],
    textEn:
      "Slay the Spire 2 AI (GitHub: https://github.com/natiBirhauz/SlayTheSpire2-AI) is an end-to-end Reinforcement Learning system training a Maskable Actor-Critic (PPO) PyTorch agent to play Slay the Spire 2 through a custom C# (.NET 9) Godot game mod over loopback TCP JSON, featuring 211-dim state extraction, 111-dim legal action masking, parallel headless orchestration, a 24/7 supervisor, Spire-ELO tracking, and a zero-install mock demo mode.",
    textHe:
      "Slay the Spire 2 AI (גיטהאב: https://github.com/natiBirhauz/SlayTheSpire2-AI) היא מערכת למידת חיזוק (RL) מקצה לקצה המאמנת סוכן Maskable PPO ב-PyTorch לשחק Slay the Spire 2 דרך מוד C# (.NET 9) מותאם ל-Godot בתקשורת TCP JSON, עם 211 ממדי מצב, מסכת 111 פעולות חוקיות, הרצה מקבילית headless, מפקח 24/7, מדד Spire-ELO ומצב Demo מלא ללא צורך במשחק.",
  },
  {
    id: "portfolio-site",
    title: "Interactive Portfolio Architecture and NATI-BOT",
    keywords: ["portfolio", "website", "site", "canvas", "polygons", "lowpoly", "bot", "natibot", "matrix", "stars", "voice", "arcade", "game", "אתר", "פורטפוליו", "פוליגונים", "רקע", "בוט", "משחק"],
    textEn:
      "This portfolio website is built with Next.js 16, React 19, TypeScript, Tailwind CSS, and Framer Motion. It features a custom auto-optimizing modular canvas with 8 distinct visual worlds (Triangles, Honeycomb, Crystal Shards, Neural Network, Energy Waves, Spiral Vortex, Code Rain Matrix, and Starfield), 7 color palettes with live Color Flow, Black Hole Supernova long-press, a lazy-loaded Full-Screen Arcade Hub (Roguelike Polygon Defender with 3D Bosses & upgrades, Star Combo, and Neural Path), hologram 3D portrait flip, bilingual Case Study modals with magnifying lens, and NATI-BOT with RAG, live Token Attention visualizer, voice input, and live site control.",
    textHe:
      "אתר הפורטפוליו הזה בנוי ב-Next.js 16, React 19, TypeScript, Tailwind CSS ו-Framer Motion. הוא כולל מנוע קנבס מודולרי חכם עם 8 עולמות ויזואליים, 7 צבעים ומעבר צבעים חי, חור שחור שמתפוצץ לסופר-נובה בלחיצה ארוכה, מרכז משחקי ארקייד בטעינה עצלה (Polygon Defender בסגנון Roguelike עם בוס 3D ושיפורים, Star Combo ו-Neural Path), היפוך הולוגרמה ב-3D, חלונות Case Study עם זכוכית מגדלת, ואת NATI-BOT בסטרימינג עם RAG, מציג Token Attention חי, קלט קולי ושליטה ישירה באתר.",
  },
  {
    id: "personality",
    title: "Personality and Hobbies",
    keywords: ["personality", "hobbies", "gaming", "cooking", "fun", "team", "תחביבים", "אופי", "גיימינג", "בישול"],
    textEn:
      "Nati is an extrovert with natural leadership skills and great energy in engineering teams. Outside of coding, he is an avid PC and PlayStation gamer and loves culinary arts, developing his own original gourmet cooking recipes.",
    textHe:
      "נתי הוא אדם חברותי ומלא אנרגיה, מנהיג טבעי שמתחבר בקלות לאנשים ומשתלב מעולה בצוותים. מחוץ לעולם התכנות הוא גיימר נלהב (PC ו-PlayStation) ואוהב מאוד לבשל ולפתח מתכונים מקוריים משלו.",
  },
];

export default AGENT_DOCS;
