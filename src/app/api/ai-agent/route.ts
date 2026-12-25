import { AGENT_DOCS, AgentDoc } from "./docs";
import SYSTEM_PROMPT from "./systemPrompt";

const RATE_LIMIT_MAP: Map<string, number[]> = new Map();
const MAX_MSGS = parseInt(process.env.MAX_MSGS_PER_IP || "25", 10);
const WINDOW_MS = parseInt(process.env.RATE_LIMIT_WINDOW_MS || String(60 * 60 * 1000), 10);
const MAX_HISTORY_MESSAGES = 12;
const MAX_CHAR_PER_MESSAGE = 1200;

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

1. לחץ כמה פעמים על תמונת הפרופיל של נתי למעלה — היא מתהפכת ב-3D לתמונת Neon AI ומחליפה רקעים וצבעים.
2. לחיצה רגילה או לחיצה כפולה על אזור ריק ברקע — גל הדף ופיצוץ פוליגונים צבעוני.
3. החזקת לחיצה ארוכה על אזור ריק ברקע — מפעילה כוח משיכה ששואב אליך את הפוליגונים והצורות 3D.
4. תפוס ולחץ ישירות על היהלום הצבעוני הנדיר שנופל ברקע לפיצוץ קשת!
5. תקליד boom (או נםםצ במקלדת עברית) מחוץ לשדות טקסט — פיצוץ זיקוקים על כל המסך!
6. שים לב מדי פעם לשביט זוהר שחוצה את המסך ברקע.`
      : `You caught me! Here are all the hidden Easter eggs on this site:

1. Click Nati's hero portrait repeatedly — 3D coin-flip into his Neon AI portrait plus live background & color morphs.
2. Single-click or double-click any empty spot on the background for shockwaves and rainbow bursts.
3. Press & hold on an empty background area for a magnetic gravity pull on polygons and 3D shapes.
4. Catch and click the rare rainbow crystal falling in the background for a prism burst!
5. Type "boom" anywhere on your keyboard outside text inputs for a full-screen BOOM fireworks burst!
6. Watch for the occasional glowing shooting comet streaking across the background.`;
  }

  // 3. Portfolio / This Website Architecture
  if (
    /איך נבנה האתר|האתר הזה|הפורטפוליו|פוליגונים|how was this (site|portfolio|website)|about this (site|portfolio)|low-poly/.test(
      eq
    )
  ) {
    return isHebrew
      ? `האתר הזה בנוי ב-Next.js 16, React 19, TypeScript, Tailwind CSS ו-Framer Motion. הרקע רץ על מנוע קנבס חכם עם התאמת ביצועים אוטומטית — כולל 6 סגנונות שונים לגמרי (משולשים, חלת דבש, שברי קריסטל, רשת נוירונים עם פולסים חיים, גלי אנרגיה וספירלה), 6 צבעים + מעבר צבעים חי המסונכרן לכל האתר, צורות 3D מעורבבות עם יהלומים צבעוניים נדירים (Easter Eggs) ואפקטי קליק — וכמובן אותי, NATI-BOT, בסטרימינג על Edge עם RAG.`
      : `This portfolio runs on Next.js 16, React 19, TypeScript, Tailwind CSS, and Framer Motion. The background uses a custom auto-scaling high-FPS canvas engine with 6 distinct visual worlds (Triangles, Honeycomb, Crystal Shards, Neural Network with live pulses, Energy Waves, and Spiral Vortex), 6 palettes + full-site live Color Flow, mixed falling 3D shapes with rare rainbow Easter-egg crystals, interactive click & avatar bursts, and me (NATI-BOT) streaming on Edge with RAG.`;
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
  if (/למה לגייס|למה לבחור|חוזקות|יתרון|why hire|why nati|strengths/.test(eq)) {
    return isHebrew
      ? `מה שמייחד את נתי הוא השילוב הנדיר בין עומק הנדסי ב-AI (תואר שני בהתמחות AI + פרויקטים עובדים ב-LangGraph ו-RAG), יכולת Full-Stack מקצה לקצה, ומנהיגות מוכחת תחת לחץ ממאות ימי פיקוד ביחידת חושן-מבא וניסיון בפרויקטים ביטחוניים ברפאל ואלביט. הוא לומד מהר, משתלב טבעית בצוות ולוקח בעלות מלאה על משימות.`
      : `What sets Nati apart is a rare mix of graduate-level AI engineering (M.Sc. + shipped LangGraph/RAG platforms), end-to-end Full-Stack delivery, and battle-tested team leadership from 400+ reserve days leading encrypted telecom teams in IDF Unit Hoshen-MABA and defense work with REFAEL and Elbit. He ramps up fast and owns problems end to end.`;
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
  if (/comm-it|commit|bezeq|refael|elbit|עבודה|תעסוק|רפאל|אלביט|בזק|scratch|סקרץ/.test(eq)) {
    return isHebrew
      ? `ניסיון בתעשייה:
QA ואינטגרטור ב-Comm-IT (2017–2018): פרויקטים ביטחוניים ברפאל ובאלביט מערכות בסיווג אזרחי 3 — פיתוח אוטומציה ב-Python, Java ואנדרואיד, ותפעול ציוד Cisco, Juniper ו-Check Point.
טכנאי אינטרנט וטלפוניה בבזק (2016–2017): סיבים אופטיים, DSLAM ותקשורת עסקית.
מורה ל-Scratch במסגרת מלגה (2020–2022): הוראת יסודות תכנות וחשיבה אלגוריתמית.`
      : `Industry Experience:
QA Engineer & Integrator at Comm-IT (2017–2018): Defense projects at REFAEL and Elbit Systems (Civil Clearance 3) — built automation tools in Python, Java, and Android; operated Cisco, Juniper, and Check Point equipment.
Internet & Telephony Technician at Bezeq Ltd (2016–2017): Optical fiber, DSLAM units, and enterprise telephony.
Scratch Teacher on scholarship (2020–2022): Taught programming logic to students.`;
  }

  // 19. Contact & Hiring (fixed LinkedIn URL!)
  if (/contact|email|phone|reach|hire|hiring|מייל|אימייל|טלפון|צור קשר|יצירת קשר|גיוס|ראיון|לינקדאין|linkedin/.test(eq)) {
    return isHebrew
      ? `אפשר ליצור קשר ישיר עם נתי כאן:

מייל: nati4455@gmail.com
טלפון: 054-6350098
מיקום: נתניה, ישראל
לינקדאין: https://www.linkedin.com/in/nati-birhauz-296724159/
גיטהאב: https://github.com/natiBirhauz

נתי פתוח להזדמנויות מאתגרות בתחומי הנדסת AI, סוכני LLM ופיתוח Full-Stack וישמח לשוחח!`
      : `You can reach Netanel (Nati) Birhauz directly via:

Email: nati4455@gmail.com
Phone: 054-6350098
Location: Netanya, Israel
LinkedIn: https://www.linkedin.com/in/nati-birhauz-296724159/
GitHub: https://github.com/natiBirhauz

He is open to exciting roles in AI Software Engineering, LLM agents, and Full-Stack development.`;
  }

  // 20. Comprehensive Background / CV
  if (/רקע|קורות חיים|קו"ח|קו״ח|רזומה|מי זה נתי|ספר.*על נתי|resume|\bcv\b|background|about nati/.test(eq)) {
    return isHebrew
      ? `נתנאל (נתי) בירהאוז הוא מהנדס תוכנה ומומחה AI מנתניה שמתכנת מגיל 15 ולומד כיום לתואר שני בהנדסת תוכנה (התמחות AI) במכללת עזריאלי.

הוא משלב פיתוח סוכני AI אוטונומיים (LangGraph), מערכות RAG ויישומי Full-Stack (כמו DataMap, EmotionFlow ו-OpenBars) עם ניסיון פיקודי עשיר מ-400+ ימי מילואים ביחידת חושן-מבא וניסיון ביטחוני ברפאל ואלביט דרך Comm-IT.

ליצירת קשר: nati4455@gmail.com | https://www.linkedin.com/in/nati-birhauz-296724159/`
      : `Netanel (Nati) Birhauz is an AI Software Engineer and Full-Stack Developer from Netanya who has been coding since age 15 and is currently completing his M.Sc. in Software Engineering (A.I. Focus) at Azrieli College of Engineering.

He pairs hands-on LangGraph agent, RAG, and Full-Stack builds (DataMap, EmotionFlow, OpenBars) with proven operational leadership from 400+ wartime reserve days in IDF Unit Hoshen-MABA and defense integration work at Comm-IT (REFAEL & Elbit).

Contact: nati4455@gmail.com | https://www.linkedin.com/in/nati-birhauz-296724159/`;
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
  const cleanedText = text.replace(/\*\*/g, "").replace(/\*/g, "");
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
            content = content.replace(/\*\*/g, "").replace(/\*/g, "");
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
          let content = parsed?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (content) {
            content = content.replace(/\*\*/g, "").replace(/\*/g, "");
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

    const retrieved = retrieveRelevant(query);
    const isHebrew = /[\u0590-\u05FF]/.test(query);
    const contextText = retrieved
      .map((r) => `- ${r.title}: ${isHebrew ? r.textHe : r.textEn}`)
      .join("\n");
    const systemPrompt = `${SYSTEM_PROMPT}\n\nRetrieved Context:\n${contextText}`;

    const GEMINI_KEY = process.env.GEMINI_API_KEY;
    const OPENAI_KEY = process.env.OPENAI_API_KEY;

    // Tier 1 & 2: Google Gemini (up-to-date fast models)
    if (GEMINI_KEY) {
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
        generationConfig: { maxOutputTokens: 1024, temperature: 0.65 },
      };

      const modelsToTry = ["gemini-2.5-flash", "gemini-2.0-flash"];
      for (const model of modelsToTry) {
        try {
          const geminiRes = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse&key=${GEMINI_KEY}`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(requestPayload),
              signal: AbortSignal.any([req.signal, AbortSignal.timeout(9000)]),
            }
          );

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
          // cascade to next model
        }
      }
    }

    // Tier 3: OpenAI Fallback
    if (OPENAI_KEY) {
      try {
        const outMessages: Message[] = [{ role: "system", content: systemPrompt }, ...messages];
        const res = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${OPENAI_KEY}`,
          },
          body: JSON.stringify({ model: "gpt-4o-mini", messages: outMessages, stream: true }),
          signal: AbortSignal.any([req.signal, AbortSignal.timeout(9000)]),
        });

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

export const runtime = "edge";
export const maxDuration = 30;
