import { AGENT_DOCS } from './docs';
import SYSTEM_PROMPT from './systemPrompt';

// In-memory rate limiter per IP
const RATE_LIMIT_MAP: Map<string, number[]> = new Map();
const MAX_MSGS = parseInt(process.env.MAX_MSGS_PER_IP || '20', 10);
const WINDOW_MS = parseInt(process.env.RATE_LIMIT_WINDOW_MS || String(60 * 60 * 1000), 10); // 1 hour

type Message = { role: 'user' | 'assistant' | 'system'; content: string };

function retrieveRelevant(query: string) {
  const normalized = query.toLowerCase().replace(/[^\w\s\u0590-\u05FF]/g, ' ');
  const terms = normalized
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !['the', 'and', 'for', 'are', 'what', 'who', 'how', 'is', 'in', 'of', 'to', 'with', 'about', 'tell', 'me', 'את', 'של', 'על', 'מה', 'מי', 'איך', 'האם'].includes(w));

  if (terms.length === 0) {
    return AGENT_DOCS.slice(0, 3);
  }

  const scored = AGENT_DOCS.map((doc) => {
    let score = 0;
    const docTitle = doc.title.toLowerCase();
    const docText = doc.text.toLowerCase();
    for (const term of terms) {
      if (docTitle.includes(term)) score += 3;
      if (docText.includes(term)) score += 1;
    }
    return { ...doc, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const hits = scored.filter((d) => d.score > 0).slice(0, 4);
  return hits.length > 0 ? hits : AGENT_DOCS.slice(0, 3);
}

function generateLocalAnswer(query: string, retrievedDocs: typeof AGENT_DOCS): string {
  const q = query.toLowerCase().trim();
  const isHebrew = /[\u0590-\u05FF]/.test(query);

  // 1. Identity & Name queries
  if (
    q.includes('who are you') ||
    q.includes('what is your name') ||
    q.includes('your name') ||
    q.includes('what are you') ||
    q.includes('who is nati-bot') ||
    q.includes('מי אתה') ||
    q.includes('מה השם שלך') ||
    q.includes('איך קוראים לך') ||
    q.includes('מי זה')
  ) {
    if (isHebrew) {
      return `שלום! אני **Nati-Bot**, העוזר החכם הרשמי של **נתנאל (נתי) בירהאוז**.\n\nאני כאן כדי לענות על שאלות בנוגע ליכולות הטכניות של נתי, הפרויקטים שלו (כמו DataMap ו-EmotionFlow), לימודי התואר השני ב-AI, והניסיון המקצועי שלו. איך אוכל לעזור?`;
    }
    return `Hello! I am **Nati-Bot**, the official AI portfolio assistant for **Netanel (Nati) Birhauz**.\n\nI can answer any questions about Nati's technical skills, full-stack & AI projects (like **DataMap** and **EmotionFlow-LLM**), graduate education (M.Sc. in AI), and engineering background. What would you like to know?`;
  }

  // 2. Greetings
  if (
    q === 'hi' ||
    q === 'hello' ||
    q === 'hey' ||
    q === 'שלום' ||
    q === 'היי' ||
    q.startsWith('hi ') ||
    q.startsWith('hello ') ||
    q.startsWith('hey ') ||
    q.includes('good morning') ||
    q.includes('בוקר טוב') ||
    q.includes('ערב טוב')
  ) {
    if (isHebrew) {
      return `שלום וברוך הבא! אני Nati-Bot. תוכל לשאול אותי על פרויקטים של נתנאל (DataMap, EmotionFlow), הסטאק הטכנולוגי שלו ב-AI ו-Web, הניסיון המקצועי שלו, או דרכי יצירת קשר. במה תרצה שנתמקד?`;
    }
    return `Hello and welcome! I am Nati-Bot. You can ask me about Netanel's projects (DataMap, EmotionFlow), his technical skills in AI and full-stack development, his background, or how to contact him. How can I assist you today?`;
  }

  // 3. DataMap specifically (Check if question is specifically about DataMap, and if it also asks about RAG)
  const isDataMap = q.includes('datamap') || q.includes('data map') || q.includes('דאטה מאפ') || q.includes('דאטהמאפ');
  const isRAG = q.includes('rag') || q.includes('retrieval') || q.includes('ריטריבל');

  if (isDataMap && isRAG) {
    if (isHebrew) {
      return `**כיצד נבנה DataMap ומה תפקידו של RAG בפרויקט:**\n\n` +
        `• **ארכיטקטורה ומימוש:**\n` +
        `  - **Frontend:** ממשק אינטראקטיבי שנבנה ב-**Next.js**, React ו-TypeScript, המאפשר תצוגה חזותית ומיפוי של מרחבי Embeddings בדו-ממד ובתלת-ממד.\n` +
        `  - **Backend:** שרת **Python / FastAPI** המבצע חישובי Embeddings מהירים והורדת מימדים (באמצעות אלגוריתמי UMAP / t-SNE) לזיהוי אשכולות סמנטיים (Semantic Clusters).\n\n` +
        `• **תפקיד ה-RAG (Retrieval-Augmented Generation):**\n` +
        `  - ב-DataMap, מערכת RAG משמשת לגשר בין מאגר הווקטורים לבין מודל השפה.\n` +
        `  - במקום להסתמך על זיכרון סטאטי של המודל, המערכת מאחזרת (Retrieve) דוגמאות Prompt-Response רלוונטיות ביותר מתוך ה-Dataset ומזריקה אותן כהקשר (Augmentation) לצורך ניתוח, כוונון מודלים (Fine-Tuning) והערכת ביצועים ללא הזיות (Hallucinations).`;
    }
    return `**How DataMap was built & the role of RAG:**\n\n` +
      `• **Architecture & Tech Stack:**\n` +
      `  - **Frontend:** Built with **Next.js, React, and TypeScript**, providing an interactive visual explorer for high-dimensional prompt-response datasets.\n` +
      `  - **Backend:** Powered by **Python & FastAPI**, handling low-latency vector embeddings calculation, semantic clustering, and dimensionality reduction (UMAP / t-SNE).\n\n` +
      `• **The Role of RAG (Retrieval-Augmented Generation):**\n` +
      `  - In DataMap, RAG bridges the vector embedding index with generative models.\n` +
      `  - Instead of relying on static model weights, the RAG pipeline dynamically retrieves the most semantically relevant prompt-response pairs from the dataset vector store.\n` +
      `  - This grounds the analysis in actual benchmark data, enables semantic exploration of fine-tuning corpora, and eliminates model hallucinations during evaluation.`;
  }

  if (isDataMap) {
    if (isHebrew) {
      return `**DataMap** היא פלטפורמת Full-Stack שפותחה על ידי נתנאל לחקירה, מיפוי ויזואלי ותיוג של מערכי נתוני Prompt-Response עבור מודלי שפה (LLMs):\n\n` +
        `• **מטרה:** לאפשר לחוקרי AI ומפתחים לנתח מרחבים סמנטיים, לזהות פערים בנתוני האימון ולאתר הטיות (Bias) לפני ביצוע Fine-Tuning.\n` +
        `• **יכולות מפתח:** תצוגה גרפית אינטראקטיבית של Embeddings, תיוג וסינון מהיר לפי קטגוריות, וחיפוש סמנטי.\n` +
        `• **סטאק טכנולוגי:** Next.js, React, TypeScript, Python, FastAPI, ואלגוריתמי Clustering (UMAP/t-SNE).`;
    }
    return `**DataMap** is a full-stack AI platform built by Netanel to explore, map, and visualize prompt-response datasets for LLMs:\n\n` +
      `• **Purpose:** Helps AI engineers and researchers analyze semantic vector spaces, identify dataset gaps, and detect bias prior to model fine-tuning.\n` +
      `• **Key Features:** Interactive 2D/3D visualization of semantic clusters, dataset filtering/tagging, and similarity search over thousands of prompt-response pairs.\n` +
      `• **Tech Stack:** Next.js, React, TypeScript, Python, FastAPI, and vector embedding pipelines.`;
  }

  // 4. EmotionFlow specifically
  if (q.includes('emotion') || q.includes('flow') || q.includes('אמושן') || q.includes('רגש')) {
    if (isHebrew) {
      return `**EmotionFlow-LLM** הוא כלי כתיבה יצירתית מבוסס AI שפותח על ידי נתנאל, המאפשר שליטה מדויקת בגוון הרגשי של טקסטים הנוצרים על ידי AI:\n\n` +
        `• **איך זה עובד:** המשתמש יכול לווסת את העוצמה של 8 רגשות יסוד (שמחה, אמון, פחד, הפתעה, עצב, גועל, כעס, ציפייה) ולקבל טקסטים מותאמים רגשית.\n` +
        `• **תמיכה דו-לשונית:** מייצר סיפורים, מיילים, פיצ'ים ופוסטים בעברית ובאנגלית בדיוק רגשי גבוה.\n` +
        `• **סטאק טכנולוגי:** Python, **LangGraph** (לניהול Agentic Workflows מורכבים), מודלי LLM מתקדמים וממשק משתמש אינטראקטיבי.`;
    }
    return `**EmotionFlow-LLM** is an AI creative writing assistant built by Netanel that gives users fine-grained control over the emotional tone of AI-generated content:\n\n` +
      `• **How it works:** Users calibrate sliders across 8 core emotional dimensions (Joy, Trust, Fear, Surprise, Sadness, Disgust, Anger, Anticipation) to shape text outputs.\n` +
      `• **Bilingual:** Generates high-quality stories, business pitches, and social copy in both **English and Hebrew**.\n` +
      `• **Tech Stack:** Python, **LangGraph** (for multi-step agentic orchestration), and a modern responsive interface.`;
  }

  // 5. Find Me (תמצא לי)
  if (q.includes('find me') || q.includes('תמצא') || q.includes('מחירים') || q.includes('מוצרים')) {
    if (isHebrew) {
      return `**תמצא לי (Find Me):** מנוע חיפוש חכם מבוסס AI לחיזוי זמינות ומחירים של מוצרי צריכה בישראל.\n\n` +
        `• **יכולות:** סריקת אתרי סחר ישראליים, נרמול נתונים, ושימוש באלגוריתמי חיזוי ומודלי למידת מכונה כדי לאתר את המחירים הטובים ביותר וזמני מלאי צפויים.\n` +
        `• **סטאק:** Python, כלי Web Scraping, ו-Data Normalization Pipelines.`;
    }
    return `**Find Me (תמצא לי):** An AI-driven predictive search tool designed for Israeli consumer goods.\n\n` +
      `• **Capabilities:** Tracks pricing trends, crawls retail sources, and predicts product availability using data normalization and predictive models.\n` +
      `• **Tech Stack:** Python, web scraping pipelines, and machine learning models.`;
  }

  // 6. BallStrike or Games
  if (q.includes('ballstrike') || q.includes('ball strike') || q.includes('משחק') || q.includes('game') || q.includes('unity')) {
    if (isHebrew) {
      return `**BallStrike:** משחק ארקייד והתחמקות תלת-ממדי שפותח במנוע **Unity** באמצעות **C++** כחלק מההכשרה האקדמית של נתנאל. המשחק כולל סימולציות פיזיקליות, אפקטי חלקיקים ומכניקת תנועה מהירה.`;
    }
    return `**BallStrike:** A fast-paced 3D arcade dodging game developed in the **Unity** engine using **C++**. It features real-time physics simulations, particle effects, and responsive gameplay mechanics.`;
  }

  // 7. Amitsim
  if (q.includes('amitsim') || q.includes('עמיתסים')) {
    if (isHebrew) {
      return `**Amitsim (עמיתסים):** אפליקציית Web שנבנתה עבור עמותת עמיתסים, תוך שימוש ב-**React, HTML, CSS ו-Firebase** לניהול אירועים, פעילויות קהילה ועדכונים בזמן אמת.`;
    }
    return `**Amitsim:** A full-featured web application built for the Amitsim non-profit organization using **React, HTML, CSS, and Firebase** for real-time community engagement, event management, and member communication.`;
  }

  // 8. RAG specifically (when DataMap isn't mentioned)
  if (isRAG) {
    if (isHebrew) {
      return `**מה זה RAG (Retrieval-Augmented Generation)?**\n\n` +
        `RAG היא ארכיטקטורה המשלבת מודלי שפה (LLMs) עם מנגנון שליפת מידע ממאגרי ידע חיצוניים (כגון Vector Databases):\n\n` +
        `1. **Retrieval (שליפה):** השאילתה מומרת ל-Embedding ונשלפים המסמכים הרלוונטיים ביותר לפי דמיון סמנטי.\n` +
        `2. **Augmentation (העשרה):** המסמכים שנשלפו מוזרקים ל-Prompt כהקשר מאומת.\n` +
        `3. **Generation (יצירה):** מודל השפה מפיק תשובה מדויקת המבוססת על העובדות שנשלפו, מה שמונע הזיות (Hallucinations).\n\n` +
        `נתנאל משתמש ב-RAG הן בפרויקט **DataMap** והן במערכות סוכני AI חכמות.`;
    }
    return `**What is RAG (Retrieval-Augmented Generation)?**\n\n` +
      `RAG is an AI architecture that enhances LLM accuracy by retrieving factual information from an external vector database before generating a response:\n\n` +
      `1. **Retrieval:** Converts user queries into vector embeddings and searches for semantically similar documents.\n` +
      `2. **Augmentation:** Injects the retrieved documents into the LLM context prompt.\n` +
      `3. **Generation:** The model answers using the supplied context, virtually eliminating hallucinations.\n\n` +
      `Netanel leverages RAG in **DataMap** for dataset analysis and in custom AI agent pipelines.`;
  }

  // 9. All projects overview (only if explicitly asked for "projects" or "what projects")
  if (q.includes('projects') || q.includes('פרויקטים') || q.includes('what did he build') || q.includes('מה בנה')) {
    if (isHebrew) {
      return `הפרויקטים המובילים של **נתנאל בירהאוז**:\n\n` +
        `1. **DataMap:** כלי לחקירה, מיפוי סמנטי וויזואליזציה של Datasets עבור LLMs.\n` +
        `2. **EmotionFlow-LLM:** כלי כתיבה יצירתית מבוסס LangGraph לוויסות רגשי של טקסט ב-8 רגשות.\n` +
        `3. **תמצא לי (Find Me):** מנוע חיפוש וחיזוי מבוסס AI למוצרי צריכה בישראל.\n` +
        `4. **BallStrike:** משחק פעולה תלת-ממדי ב-Unity (C++).\n` +
        `5. **Amitsim:** אפליקציית Web מבוססת React ו-Firebase.\n\n` +
        `תרצה העמקה טכנית על אחד מהם?`;
    }
    return `Key projects developed by **Netanel Birhauz**:\n\n` +
      `1. **DataMap:** Full-stack visual exploration and semantic mapping of LLM datasets.\n` +
      `2. **EmotionFlow-LLM:** AI creative writing tool controlling emotional coloring via LangGraph.\n` +
      `3. **Find Me (תמצא לי):** Predictive AI search engine for Israeli retail products.\n` +
      `4. **BallStrike:** 3D arcade physics game developed in Unity (C++).\n` +
      `5. **Amitsim:** React & Firebase community platform.\n\n` +
      `Would you like technical details on any specific project?`;
  }

  // 10. Skills / Stack
  if (
    q.includes('skill') ||
    q.includes('stack') ||
    q.includes('technolog') ||
    q.includes('abilities') ||
    q.includes('languages') ||
    q.includes('frameworks') ||
    q.includes('כישור') ||
    q.includes('יכולת') ||
    q.includes('סטאק') ||
    q.includes('טכנולוג') ||
    q.includes('שפות')
  ) {
    if (isHebrew) {
      return `תחומי המומחיות והכישורים העיקריים של **נתנאל (נתי) בירהאוז**:\n\n` +
        `• **בינה מלאכותית (AI & ML):** סוכני AI, מודלי RAG, כוונון עדין (Fine-Tuning), LangGraph, PyTorch, TensorFlow.\n` +
        `• **פיתוח Full-Stack:** Next.js, React, TypeScript, Node.js, FastAPI, Python, Tailwind CSS, Three.js/WebGL.\n` +
        `• **שפות תכנות:** Python, C#, C++, Java, JavaScript, TypeScript, C, HTML/CSS, CUDA.\n` +
        `• **תשתיות ורשתות:** ניתוב TCP/IP, חומרת Cisco/Juniper, הצפנות Check Point, לינוקס, Docker, Git, CI/CD, Vercel.\n` +
        `• **ניסיון מנהיגותי:** ראש צוות מילואים ביחידת חושן-מב"א עם מעל 400 ימי שירות פעילים.`;
    }
    return `**Netanel (Nati) Birhauz's Core Skills:**\n\n` +
      `• **AI & Machine Learning:** AI Agent architectures (LangGraph), RAG systems, model fine-tuning, PyTorch, TensorFlow.\n` +
      `• **Full-Stack & Web:** Next.js, React, TypeScript, Node.js, FastAPI, Python, Tailwind CSS, Three.js/WebGL.\n` +
      `• **Languages:** Python, C#, C++, Java, JavaScript, TypeScript, C, HTML/CSS, CUDA.\n` +
      `• **Infrastructure & Networking:** Enterprise TCP/IP routing, Cisco, Juniper, Check Point encryptors, Linux, Docker, Git, CI/CD, Vercel.\n` +
      `• **Leadership:** IDF Unit Hoshen-MABA Reservist Team Leader with 400+ active duty days.`;
  }

  // 11. Education
  if (
    q.includes('educat') ||
    q.includes('degree') ||
    q.includes('college') ||
    q.includes('university') ||
    q.includes('azrieli') ||
    q.includes('gpa') ||
    q.includes('תואר') ||
    q.includes('לימוד') ||
    q.includes('עזריאלי') ||
    q.includes('מכללה')
  ) {
    if (isHebrew) {
      return `**השכלה ואקדמיה:**\n\n` +
        `• **תואר שני (M.Sc.) בהנדסת תוכנה בהתמחות AI:** מכללת עזריאלי (2025-הווה).\n` +
        `• **תואר ראשון (B.Sc.) בהנדסת תוכנה:** מכללת עזריאלי (2019-2024), סיים בממוצע 87. ציונים בולטים: DevOps (100), פיתוח אנדרואיד (100), פיתוח Web (90), מונחה עצמים (89).\n` +
        `• **הנדסאי תוכנה:** מכללת אורט גבעת רם (2011-2012) בממוצע 93.`;
    }
    return `**Education & Academic Background:**\n\n` +
      `• **M.Sc. in Software Engineering (AI Specialization):** Azrieli College of Engineering (2025–Present).\n` +
      `• **B.Sc. in Software Engineering:** Azrieli College of Engineering (2019–2024), graduated with an 87 GPA. Notable grades: DevOps (100), Android (100), Web Development (90), OOP (89).\n` +
      `• **Software Technician Degree:** Ort Givat Ram College (2011–2012) with a 93 GPA.`;
  }

  // 12. Military & Professional Experience
  if (
    q.includes('militar') ||
    q.includes('army') ||
    q.includes('idf') ||
    q.includes('hoshen') ||
    q.includes('reserve') ||
    q.includes('experience') ||
    q.includes('work') ||
    q.includes('comm-it') ||
    q.includes('bezeq') ||
    q.includes('צבא') ||
    q.includes('מילואים') ||
    q.includes('חושן') ||
    q.includes('ניסיון') ||
    q.includes('עבודה')
  ) {
    if (isHebrew) {
      return `**ניסיון מקצועי וצבאי:**\n\n` +
        `• **צה"ל - יחידת חושן-מב"א:** ראש צוות במילואים (2024-2025) עם למעלה מ-400 ימי מילואים בניהול תשתיות תקשורת קריטיות.\n` +
        `• **צה"ל - יחידת חושן:** ראש צוות רשתות (2012-2015).\n` +
        `• **Comm-IT:** בודק תוכנה ואינטגרטור (2017-2018) ברפאל (REFAEL) ואלביט מערכות, סיווג אזרחי 3.\n` +
        `• **בזק (Bezeq):** טכנאי אינטרנט וטלפוניה (2016-2017).\n` +
        `• **הוראת תכנות:** מדריך תכנות וחשיבה לוגית בסביבת Scratch (2020-2022).`;
    }
    return `**Professional & Military Experience:**\n\n` +
      `• **IDF Unit Hoshen-MABA:** Team Leader (Reservist, 2024–2025) with over 400 active reserve days managing mission-critical telecommunication infrastructure.\n` +
      `• **IDF Unit Hoshen:** Network Team Leader (2012–2015).\n` +
      `• **Comm-IT:** QA & Integrator (2017–2018) contracted at REFAEL Ltd & Elbit Systems (Civilian Clearance Level 3).\n` +
      `• **Bezeq Ltd:** Internet & Telephony Technician (2016–2017).\n` +
      `• **Programming Instructor:** Taught software logic & Scratch programming (2020–2022).`;
  }

  // 13. Contact & Hiring
  if (
    q.includes('contact') ||
    q.includes('email') ||
    q.includes('phone') ||
    q.includes('reach') ||
    q.includes('hire') ||
    q.includes('hiring') ||
    q.includes('job') ||
    q.includes('מייל') ||
    q.includes('טלפון') ||
    q.includes('צור קשר') ||
    q.includes('יצירת קשר') ||
    q.includes('גיוס') ||
    q.includes('עבודה')
  ) {
    if (isHebrew) {
      return `תוכל ליצור קשר ישירות עם **נתנאל (נתי) בירהאוז**:\n\n` +
        `• **אימייל:** nati4455@gmail.com\n` +
        `• **טלפון:** 054-6350098\n` +
        `• **מיקום:** נתניה, ישראל\n` +
        `• **פרופיל:** פתוח להזדמנויות בתחומי Full-Stack ו-AI Engineering.`;
    }
    return `You can reach **Netanel (Nati) Birhauz** directly:\n\n` +
      `• **Email:** nati4455@gmail.com\n` +
      `• **Phone:** 054-6350098\n` +
      `• **Location:** Netanya, Israel\n` +
      `• **Availability:** Open to Full-Stack & AI Engineering roles.`;
  }

  // 14. Hobbies
  if (q.includes('hobb') || q.includes('cook') || q.includes('gaming') || q.includes('תחביב') || q.includes('בישול')) {
    if (isHebrew) {
      return `מעבר לפיתוח תוכנה, נתנאל הוא גיימר (PlayStation ו-PC), חובב בישול וקולינריה שמפתח מתכונים בעצמו, ואוהב טבע וחלל. הוא בעל כישורים חברתיים מעולים ומשתלב בקלות בכל צוות.`;
    }
    return `Outside of coding, Netanel is an avid gamer (PlayStation & PC), passionate about culinary arts and recipe creation, and loves nature and space. He is an extrovert who thrives in team environments.`;
  }

  // 15. Grounded fallback matching retrieved documents
  const doc = retrievedDocs[0];
  if (doc) {
    if (isHebrew) {
      return `לגבי שאלתך:\n\n**${doc.title}:** ${doc.text}\n\nרוצה לדעת עוד על פרויקט או יכולת ספציפית? תוכל גם לפנות לנתי ב-nati4455@gmail.com.`;
    }
    return `Regarding your question:\n\n**${doc.title}:** ${doc.text}\n\nFeel free to ask for more details on any specific topic, or reach Nati at **nati4455@gmail.com**.`;
  }

  // 16. Default friendly response
  if (isHebrew) {
    return `אני Nati-Bot, העוזר החכם של נתנאל בירהאוז. אוכל לענות לך על הסטאק הטכנולוגי שלו, פרויקטים כמו DataMap ו-EmotionFlow, השכלה או דרכי יצירת קשר (nati4455@gmail.com). על מה תרצה לשמוע?`;
  }
  return `I am Nati-Bot, Netanel Birhauz's AI assistant. I can answer questions about his tech stack, projects like DataMap and EmotionFlow, background, or contact details (nati4455@gmail.com). What would you like to explore?`;
}

function streamLocalResponse(text: string): Response {
  const encoder = new TextEncoder();
  const words = text.split(/(\s+)/);
  let index = 0;

  const stream = new ReadableStream({
    async pull(controller) {
      if (index >= words.length) {
        controller.enqueue(encoder.encode('data: [DONE]\n\n'));
        controller.close();
        return;
      }
      const chunkWords = words.slice(index, index + 3).join('');
      index += 3;
      const payload = JSON.stringify({
        choices: [{ delta: { content: chunkWords }, finish_reason: null }],
      });
      controller.enqueue(encoder.encode(`data: ${payload}\n\n`));
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  });
}

function createGeminiToOpenAITransformer() {
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  let lineBuffer = '';

  return new TransformStream({
    transform(chunk, controller) {
      lineBuffer += decoder.decode(chunk, { stream: true });
      const lines = lineBuffer.split('\n');
      // Keep the last partial line in lineBuffer across chunk boundaries
      lineBuffer = lines.pop() ?? '';

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line.startsWith('data:')) continue;
        const data = line.replace(/^data:\s*/, '').trim();
        if (!data || data === '[DONE]') continue;
        try {
          const parsed = JSON.parse(data);
          const content = parsed?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (content) {
            const openAIChunk = JSON.stringify({
              choices: [{ delta: { content }, finish_reason: null }],
            });
            controller.enqueue(encoder.encode(`data: ${openAIChunk}\n\n`));
          }
        } catch {
          // Line was incomplete or malformed; buffered for next chunk
        }
      }
    },
    flush(controller) {
      if (lineBuffer.trim().startsWith('data:')) {
        const data = lineBuffer.trim().replace(/^data:\s*/, '').trim();
        try {
          const parsed = JSON.parse(data);
          const content = parsed?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (content) {
            const openAIChunk = JSON.stringify({
              choices: [{ delta: { content }, finish_reason: null }],
            });
            controller.enqueue(encoder.encode(`data: ${openAIChunk}\n\n`));
          }
        } catch {
          // ignore parse errors
        }
      }
      controller.enqueue(encoder.encode('data: [DONE]\n\n'));
    },
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const messages: Message[] = body.messages || [];
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    const query = lastUser?.content || '';

    // Rate limiting per IP
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || 'local';
    const now = Date.now();
    const recent = (RATE_LIMIT_MAP.get(ip) || []).filter((ts) => ts > now - WINDOW_MS);
    if (recent.length >= MAX_MSGS) {
      return new Response(
        JSON.stringify({ error: 'rate_limited', msg: 'Too many requests from your IP. Try again later.' }),
        { status: 429, headers: { 'Content-Type': 'application/json' } }
      );
    }
    recent.push(now);
    RATE_LIMIT_MAP.set(ip, recent);

    const retrieved = retrieveRelevant(query);
    const contextText = retrieved.map((r) => `- ${r.title}: ${r.text}`).join('\n');
    const systemPrompt = `${SYSTEM_PROMPT}\n\nContext:\n${contextText}`;

    const GEMINI_KEY = process.env.GEMINI_API_KEY;
    const OPENAI_KEY = process.env.OPENAI_API_KEY;

    // --- Tier 1 & 2: Google Gemini with Cascading Model Fallback ---
    if (GEMINI_KEY) {
      const geminiContents = messages
        .filter((m) => m.role !== 'system')
        .map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content }],
        }));

      const requestPayload = {
        contents: geminiContents.length > 0 ? geminiContents : [{ role: 'user', parts: [{ text: query || 'Hello' }] }],
        systemInstruction: {
          parts: [{ text: systemPrompt }],
        },
        generationConfig: {
          maxOutputTokens: 2048,
          temperature: 0.7,
        },
      };

      // Try modern models with fallback to 1.5-flash (resilient to peak loads)
      const modelsToTry = ['gemini-2.0-flash', 'gemini-1.5-flash'];

      for (const model of modelsToTry) {
        try {
          const geminiRes = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse&key=${GEMINI_KEY}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(requestPayload),
              signal: AbortSignal.timeout(8000), // 8s timeout to prevent Vercel FUNCTION_INVOCATION_TIMEOUT
            }
          );

          if (geminiRes.ok && geminiRes.body) {
            const transformed = createGeminiToOpenAITransformer();
            geminiRes.body.pipeThrough(transformed);
            return new Response(transformed.readable, {
              headers: {
                'Content-Type': 'text/event-stream',
                'Cache-Control': 'no-cache',
                Connection: 'keep-alive',
              },
            });
          }
          console.warn(`Gemini model ${model} failed with status:`, geminiRes.status);
        } catch (err: any) {
          console.warn(`Gemini model ${model} fetch error:`, err?.message || err);
        }
      }
    }

    // --- Tier 3: OpenAI Fallback ---
    if (OPENAI_KEY) {
      try {
        const outMessages: Message[] = [{ role: 'system', content: systemPrompt }, ...messages];
        const res = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${OPENAI_KEY}` },
          body: JSON.stringify({ model: 'gpt-4o-mini', messages: outMessages, stream: true }),
          signal: AbortSignal.timeout(8000),
        });

        if (res.ok && res.body) {
          return new Response(res.body, {
            headers: {
              'Content-Type': 'text/event-stream',
              'Cache-Control': 'no-cache',
              Connection: 'keep-alive',
            },
          });
        }
        console.warn('OpenAI failed with status:', res.status);
      } catch (err: any) {
        console.warn('OpenAI fetch error:', err?.message || err);
      }
    }

    // --- Tier 4: Intelligent Grounded Local Streamer (Guaranteed 100% Uptime) ---
    const localAnswer = generateLocalAnswer(query, retrieved);
    return streamLocalResponse(localAnswer);

  } catch (err: any) {
    // If any unexpected error occurs, still return a clean stream fallback
    const fallbackAnswer = `Hello! I am Nati-Bot, Netanel Birhauz's portfolio assistant. If you have any inquiries or would like to discuss technical projects, please contact Netanel directly at nati4455@gmail.com or 054-6350098.`;
    return streamLocalResponse(fallbackAnswer);
  }
}

export const runtime = 'edge';
export const maxDuration = 30;
