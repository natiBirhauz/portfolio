import { AGENT_DOCS, AgentDoc } from './docs';
import SYSTEM_PROMPT from './systemPrompt';

// In-memory rate limiter per IP
const RATE_LIMIT_MAP: Map<string, number[]> = new Map();
const MAX_MSGS = parseInt(process.env.MAX_MSGS_PER_IP || '25', 10);
const WINDOW_MS = parseInt(process.env.RATE_LIMIT_WINDOW_MS || String(60 * 60 * 1000), 10); // 1 hour

type Message = { role: 'user' | 'assistant' | 'system'; content: string };

function retrieveRelevant(query: string): AgentDoc[] {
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
    const docEn = doc.textEn.toLowerCase();
    const docHe = doc.textHe.toLowerCase();
    for (const term of terms) {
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

function generateLocalAnswer(query: string, retrievedDocs: AgentDoc[]): string {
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
    q.includes('מי זה nati-bot') ||
    q.includes('מי זה נתי-בוט')
  ) {
    if (isHebrew) {
      return `היי! אני Nati-Bot, העוזר האישי של נתנאל (נתי) בירהאוז. נבניתי כדי לייצג את נתי ולספר לך בצורה חמה ומדויקת על הניסיון שלו כמהנדס בינה מלאכותית ומפתח Full-Stack, על פרויקטים כמו DataMap ו-EmotionFlow, השירות הפיקודי שלו ביחידת חושן, ולימודי התואר השני. במה תרצה שנתמקד?`;
    }
    return `Hello! I am Nati-Bot, Netanel (Nati) Birhauz's personal AI assistant. I am here to share insights into Nati's technical expertise across AI and Full-Stack development, key projects like DataMap and EmotionFlow, his M.Sc. research, and his operational leadership background. What would you like to explore?`;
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
    q.includes('ערב טוב') ||
    q.includes('מה נשמע') ||
    q.includes('מה קורה')
  ) {
    if (isHebrew) {
      return `היי, שמח שהגעת! אני Nati-Bot. תוכל לשאול אותי כל שאלה על נתי: הניסיון שלו בבינה מלאכותית ומודלי שפה, איך הוא פיתח את הפרויקטים שלו, הרקע שלו ברשתות וביטחון, או איך ליצור איתו קשר ישיר. במה אוכל לעזור לך היום?`;
    }
    return `Hello and welcome! I am Nati-Bot. Feel free to ask me anything about Nati's technical background, his AI and Full-Stack projects like DataMap, his M.Sc. research, or how to get in touch with him directly. How can I help you today?`;
  }

  // 3. AI Specific Experience & Skills (Quick Prompt 2: ספר על ניסיונו וכישוריו של נתנאל בתחום ה-AI)
  const mentionsAI = q.includes('ai') || q.includes('בינה מלאכותית') || q.includes('למידת מכונה') || q.includes('machine learning') || q.includes('מודלי שפה') || q.includes('llm') || q.includes('סוכני');
  const mentionsSkillsOrExp = q.includes('ניסיון') || q.includes('ניסיונו') || q.includes('כישור') || q.includes('כישוריו') || q.includes('יכולת') || q.includes('יכולות') || q.includes('תחום') || q.includes('רקע') || q.includes('experience') || q.includes('skills');

  if (mentionsAI && mentionsSkillsOrExp) {
    if (isHebrew) {
      return `בתחום הבינה המלאכותית לנתי יש שילוב מרשים בין מחקר אקדמי מעמיק לפיתוח מערכות עובדות ומורכבות:

במחקר ולימודים אקדמיים:
נתי לומד כיום לתואר שני בהנדסת תוכנה (M.Sc) עם התמחות בבינה מלאכותית ומודלי שפה במכללת עזריאלי בירושלים. במסגרת זו הוא מתמחה ברשתות נוירונים עמוקות (Deep Neural Networks), למידת חיזוק (Reinforcement Learning) וסוכני AI אוטונומיים. בנוסף, הוא בוגר הכשרת ה-AI המתקדמת של חברת ELEVATION (שנת 2026), והסמכת Machine Learning from Theory to Practice מהפקולטה למדעי המחשב בצפון מקדוניה.

בפיתוח מעשי וארכיטקטורת מערכות:
הוא יצר את פלטפורמת DataMap – כלי Full-Stack לחוקרי ומפתחי LLM המשלב אלגוריתמי Embeddings וקלאסטרינג למיפוי ויזואלי של מערכי נתונים וארכיטקטורת RAG לשליפת הקשר ללא הזיות.
בנוסף, הוא פיתח את EmotionFlow-LLM – מערכת כתיבה יצירתית מבוססת סוכני LangGraph המאפשרת שליטה עדינה ב-8 ממדי רגש בטקסטים בעברית ובאנגלית.
ארגז הכלים שלו ב-AI כולל PyTorch, TensorFlow, LangGraph, כיוונון מודלים (Fine-Tuning), ועיבוד גרפי מקבילי עם CUDA.

תרצה לשמוע עוד על ארכיטקטורת סוכני ה-AI שלו או על אחד הפרויקטים?`;
    }
    return `In Artificial Intelligence, Nati brings a strong synergy of graduate research and practical production engineering:

Academic Research & Certifications:
He is currently pursuing an M.Sc. in Software Engineering with an AI Specialization at Azrieli College of Engineering, focusing on deep neural networks, reinforcement learning, and autonomous agents. He also holds advanced credentials including AI for Software Developers from ELEVATION (2026) and Machine Learning from Theory to Practice from North Macedonia (2026).

Production Architecture & Projects:
He engineered DataMap, a full-stack platform that clusters, maps, and visualizes high-dimensional prompt-response datasets for LLMs using semantic embeddings and RAG pipelines.
He also built EmotionFlow-LLM, an agentic writing assistant powered by LangGraph that controls emotional nuance across 8 core dimensions in Hebrew and English.
His hands-on AI toolkit includes PyTorch, TensorFlow, LangGraph, LLM fine-tuning, and CUDA acceleration.

Would you like to dive into his agentic architectures or a specific project?`;
  }

  // 4. DataMap + RAG specifically (Quick Prompt 3: איך נבנה DataMap ומה התפקיד של RAG בפרויקט?)
  const isDataMap = q.includes('datamap') || q.includes('data map') || q.includes('דאטה מאפ') || q.includes('דאטהמאפ');
  const isRAG = q.includes('rag') || q.includes('retrieval') || q.includes('ריטריבל');

  if (isDataMap && isRAG) {
    if (isHebrew) {
      return `DataMap היא פלטפורמת Full-Stack שנתי פיתח כדי לעזור לחוקרי ומפתחי AI להבין ולמפות מערכי נתונים של מודלי שפה.

איך המערכת בנויה:
הצד הוויזואלי נבנה ב-Next.js, React ו-TypeScript, ומספק חוויית חקירה אינטראקטיבית בדו-ממד ובתלת-ממד של וקטורי שיבוץ (Embeddings).
בצד השרת רץ מנוע Python ו-FastAPI שמבצע חישובי דמיון סמנטי והורדת מימדים באלגוריתמי UMAP ו-t-SNE.

מה תפקיד ה-RAG בפרויקט:
ארכיטקטורת RAG (Retrieval-Augmented Generation) משמשת כגשר חי בין מאגר הווקטורים לבין ה-LLM. במקום להסתמך רק על מה שהמודל זוכר מהאימון, המערכת שולפת דוגמאות prompt-response דומות ומזריקה אותן כהקשר חי. זה מאפשר לחקור את הנתונים לעומק, לזהות הטיות ופערים במערך האימון, ולמנוע לחלוטין הזיות בהערכת המודל.`;
    }
    return `DataMap is a full-stack AI platform developed by Netanel to map, explore, and visualize prompt-response datasets for Large Language Models.

Architecture:
The frontend is built with Next.js, React, and TypeScript, offering an interactive visual explorer for high-dimensional semantic spaces.
The backend runs on Python and FastAPI, handling vector embeddings calculations, dimensionality reduction via UMAP and t-SNE, and semantic clustering.

The Role of RAG:
Retrieval-Augmented Generation connects the vector store directly to the model. Instead of relying on static pre-trained weights, the pipeline retrieves the most semantically relevant prompt-response pairs from the dataset and injects them as verified context. This enables engineers to analyze fine-tuning corpora, inspect dataset biases, and evaluate model performance without hallucinations.`;
  }

  if (isDataMap) {
    if (isHebrew) {
      return `פרויקט DataMap הוא כלי Full-Stack שיצר נתי למיפוי ויזואלי ותיוג של דאטה-סטים למודלי שפה.

הרעיון מאחוריו הוא לתת לחוקרי בינה מלאכותית אפשרות לראות בעין את מרחבי הווקטורים (Embeddings), לזהות אשכולות סמנטיים, לאתר פערים או הטיות בנתונים, ולסנן אלפי דוגמאות בקלות לפני שעושים Fine-Tuning. הוא נבנה ב-Python, FastAPI, Next.js, ואלגוריתמי קלאסטרינג מתקדמים. המערכת זמינה לייב בכתובת data-map-beta.vercel.app.`;
    }
    return `DataMap is a full-stack AI platform built by Netanel to explore, map, and visualize prompt-response datasets for LLMs.

It allows AI engineers to visually inspect semantic vector spaces in 2D and 3D, identify clusters, and detect dataset gaps or bias before fine-tuning. The tech stack includes Next.js, React, TypeScript, Python, FastAPI, and vector clustering pipelines. It is deployed live at data-map-beta.vercel.app.`;
  }

  // 5. EmotionFlow specifically
  if (q.includes('emotion') || q.includes('flow') || q.includes('אמושן') || q.includes('רגש')) {
    if (isHebrew) {
      return `EmotionFlow-LLM הוא כלי כתיבה יצירתית חכם שנתי פיתח, שמאפשר שליטה בגוון הרגשי של טקסטים שמיוצרים על ידי AI.

המשתמש יכול לכוונן סליידרים של 8 רגשות יסוד (שמחה, אמון, פחד, הפתעה, עצב, גועל, כעס, וציפייה), והמודל מתאים את סגנון הכתיבה באופן מדויק. הכלי תומך באופן מלא גם בעברית וגם באנגלית, ומבוסס על Python יחד עם ספריית LangGraph לניהול תהליכי עבודה אוטונומיים של סוכני AI. תוכל להתנסות בו ב-emotion-flow-llm-six.vercel.app.`;
    }
    return `EmotionFlow-LLM is an AI creative writing assistant developed by Netanel that provides fine-grained control over the emotional coloring of generated text.

Users calibrate 8 core emotional dimensions (Joy, Trust, Fear, Surprise, Sadness, Disgust, Anger, and Anticipation) to shape stories, marketing copy, or pitches. It is fully bilingual in English and Hebrew and built with Python, LangGraph for agentic workflows, and Next.js.`;
  }

  // 6. Find Me (תמצא לי)
  if (q.includes('find me') || q.includes('תמצא') || q.includes('מחירים') || q.includes('מוצרים')) {
    if (isHebrew) {
      return `תמצא לי הוא מנוע חיפוש וחיזוי חכם מבוסס AI שנתי בנה עבור שוק מוצרי הצריכה בישראל. המערכת סורקת אתרי סחר, מנרמלת נתונים, ומשתמשת במודלי למידת מכונה כדי לחזות זמינות מוצרים, פערי מחירים ומגמות מלאי עבור מגוון רחב של פריטים. הפרויקט רץ ב-isr-aeli.vercel.app.`;
    }
    return `Find Me (תמצא לי) is an AI-powered predictive search engine designed for the Israeli consumer market. It crawls commercial sources, normalizes unstructured pricing data, and predicts product availability and price trends using Python and machine learning models.`;
  }

  // 7. BallStrike or Games
  if (q.includes('ballstrike') || q.includes('ball strike') || q.includes('משחק') || q.includes('game') || q.includes('unity')) {
    if (isHebrew) {
      return `BallStrike הוא משחק ארקייד והתחמקות תלת-ממדי מהיר שנתי פיתח במנוע Unity עם C++ כחלק מלימודי התואר שלו. המשחק כולל מנוע פיזיקה מותאם, אפקטים חלקיקיים ומכניקת משחק דינמית. אפשר לשחק בו ישירות ב-itch.io ולראות את הקוד ב-GitHub.`;
    }
    return `BallStrike is a fast-paced 3D arcade dodging game developed in Unity with C++. It features real-time physics simulations, particle shaders, and progressive mechanics. It is available to play on itch.io and inspect on GitHub.`;
  }

  // 7b. Open / OpenBars
  if (q.includes('openbars') || q.includes('open bars') || q.includes('אופן ברס') || q.includes('אופן') || (q.includes('open') && (q.includes('bar') || q.includes('project') || q.includes('פרויקט') || q.includes('מפה')))) {
    if (isHebrew) {
      return `OpenBars (פרויקט Open) היא פלטפורמת זמן-אמת שנתי פיתח לגילוי מעל 6,000 מקומות בילוי, ברים, מועדונים ומסעדות בישראל.

המערכת מציגה מפה אינטראקטיבית חשוכה (Dark Mode) המבוססת על Leaflet, עם מדדי עומס חיים (Live Crowdedness), סליידר סינון מרחק מדויק (0-40 ק"מ), חיפוש ערים וכתובות, שעות פתיחה ודירוגים אמיתיים. הפרויקט נבנה ב-React 19, Vite, Leaflet ו-JavaScript, וזמין לצפייה ב-GitHub (https://github.com/natiBirhauz/Open) ובלייב ב-https://open-tawny-mu.vercel.app.`;
    }
    return `OpenBars (Project Open) is a real-time nightlife and dining discovery platform engineered by Netanel.

It maps over 6,000 verified bars, clubs, pubs, and restaurants across Israel on an interactive dark-mode Leaflet map. It features real-time crowdedness metrics, precision distance filtering (0-40 km), operating hours, rating filters, and search capabilities. Built with React 19, Vite, Leaflet, and JavaScript. Live at https://open-tawny-mu.vercel.app and on GitHub at https://github.com/natiBirhauz/Open.`;
  }

  // 8. RAG explanation
  if (isRAG) {
    if (isHebrew) {
      return `RAG (קיצור של Retrieval-Augmented Generation) היא ארכיטקטורה שמשדרגת מודלי שפה על ידי חיבור שלהם למאגר מידע חיצוני מאומת, כמו מסד נתונים וקטורי.

במקום שהמודל רק ינחש על סמך מה שהוא למד בעבר (מה שגורם להזיות), ב-RAG השאילתה שלך מחפשת קודם מסמכים רלוונטיים לפי דמיון סמנטי, המסמכים האלו מועברים למודל כהקשר עובדתי, ורק אז הוא מנסח תשובה מנומקת ומדויקת. נתי משתמש ב-RAG בפרויקט DataMap ובסוכני ה-AI שהוא בונה.`;
    }
    return `RAG (Retrieval-Augmented Generation) is an AI architecture that enhances LLM accuracy by querying an external vector knowledge base before generating an answer.

First, your question is converted into an embedding to retrieve the most relevant factual context. That context is injected into the model's prompt, allowing it to produce accurate, grounded answers while eliminating hallucinations. Nati actively implements RAG in DataMap and custom AI agent workflows.`;
  }

  // 9. All projects overview
  if (q.includes('projects') || q.includes('פרויקט') || q.includes('what did he build') || q.includes('מה בנה') || q.includes('עבודות')) {
    if (isHebrew) {
      return `נתי בנה כמה פרויקטים מרשימים מאוד שמדגימים את היכולות שלו ב-AI וב-Full-Stack:

DataMap: מערכת Full-Stack לחקירה, מיפוי ויזואלי ותיוג של מאגרי נתונים למודלי שפה בעזרת embeddings, קלאסטרינג ו-RAG.
EmotionFlow-LLM: פלטפורמת כתיבה מבוססת סוכני LangGraph המאפשרת שליטה מדויקת ברגשות של הטקסט שנוצר, בעברית ובאנגלית.
OpenBars: פלטפורמת זמן-אמת לאיתור מעל 6,000 ברים ומועדונים בישראל עם מפה אינטראקטיבית חשוכה, מדדי עומס וחיפוש.
תמצא לי: מנוע חיזוי מחירים וזמינות מוצרים מבוסס AI בישראל.
BallStrike: משחק פעולה תלת-ממדי שפותח במנוע Unity ב-C++ עם פיזיקה מותאמת.
Amitsim: אפליקציית Web שנבנתה עבור עמותה קהילתית עם React ו-Firebase.

על איזה מהפרויקטים תרצה לשמוע בהרחבה?`;
    }
    return `Here are the main projects developed by Netanel:

DataMap: A full-stack platform to map, explore, and cluster prompt-response datasets for LLMs using semantic embeddings.
EmotionFlow-LLM: An agentic writing tool built with LangGraph that controls emotional coloring across 8 core emotions in Hebrew and English.
OpenBars: A real-time nightlife & dining discovery platform mapping over 6,000 venues across Israel with interactive Leaflet map and live crowd metrics.
Find Me (תמצא לי): An AI predictive retail search engine for Israeli consumer goods.
BallStrike: A fast-paced 3D arcade physics game built in Unity.
Amitsim: A community engagement web platform built with React and Firebase.

Which project would you like to dive deeper into?`;
  }

  // 10. Skills & Tech Stack (Quick Prompt 1: מה היכולות העיקריות של נתנאל בירהאוז?)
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
    q.includes('שפות') ||
    q.includes('שפה') ||
    q.includes('כלים') ||
    q.includes('כלי')
  ) {
    if (isHebrew) {
      return `הארגז הטכנולוגי של נתי מגוון ומכסה את כל שכבות הפיתוח המודרניות:

בעולם הבינה המלאכותית: פיתוח סוכני AI אוטונומיים עם LangGraph, ארכיטקטורות RAG, רשתות נוירונים עמוקות (Deep Neural Networks), מודלי שפה גדולים (LLMs), למידת חיזוק (Reinforcement Learning), כיוונון מודלים, PyTorch, TensorFlow ו-CUDA.

בפיתוח Full-Stack: הוא שולט ב-Next.js, React, TypeScript, JavaScript, Python (FastAPI ו-Flask), Node.js, Tailwind CSS, וגרפיקה מתקדמת עם Three.js ו-WebGL.

שפות תכנות: Python, ++C, סי, ג׳אווה, C#, JavaScript, TypeScript, HTML, CSS ו-CUDA.

תשתיות, ענן ורשתות: ניסיון מעמיק בניתוב ארגוני TCP/IP, מתגי ונתבי Cisco ו-Juniper, הצפנות Check Point, לינוקס, Docker, Git, CI/CD, ענן Vercel ו-Railway, וניתוח פרוטוקולים עם Wireshark.`;
    }
    return `Netanel has a well-rounded and versatile technical stack bridging AI, software engineering, and infrastructure:

Artificial Intelligence & Machine Learning: Autonomous AI Agents with LangGraph, RAG systems, Deep Neural Networks, Large Language Models, Reinforcement Learning, Model Fine-Tuning, PyTorch, TensorFlow, and CUDA GPU acceleration.

Full-Stack Engineering: Next.js, React, TypeScript, JavaScript, Python (FastAPI, Flask), Node.js, Tailwind CSS, and WebGL/Three.js.

Programming Languages: Python, C++, C, Java, C#, JavaScript, TypeScript, HTML, CSS, CUDA.

Infrastructure & Networking: Enterprise TCP/IP routing, Cisco and Juniper hardware, Check Point encryptors, Linux systems, Docker, Git, CI/CD, Vercel, Railway, and Wireshark diagnostics.`;
  }

  // 11. Certifications and Courses
  if (
    q.includes('certif') ||
    q.includes('course') ||
    q.includes('elevation') ||
    q.includes('macedonia') ||
    q.includes('הסמכ') ||
    q.includes('קורס') ||
    q.includes('תעוד') ||
    q.includes('הכשר')
  ) {
    if (isHebrew) {
      return `נתי מקפיד להעמיק ולהתעדכן בחזית הטכנולוגיה. יש לו הסמכות והכשרות בולטות ועדכניות בבינה מלאכותית:

הכשרת AI for Software Developers במסלול מתקדם של חברת ELEVATION (שנת 2026).
הסמכת Machine Learning from Theory to Practice מהפקולטה למדעי המחשב והנדסה בצפון מקדוניה (2026).
קורסי התמחות מתקדמים במסגרת התואר השני במכללת עזריאלי ברשתות נוירונים עמוקות (Deep Neural Networks), למידת חיזוק (Reinforcement Learning), וכלי ויזואליזציה מתקדמים לנתונים (2026).`;
    }
    return `Nati continuously expands his engineering depth with specialized AI certifications:

AI for Software Developers - Advanced Track from ELEVATION (2026).
Machine Learning from Theory to Practice from the Faculty of Computer Science and Engineering, North Macedonia (2026).
Graduate specialization courses at Azrieli College of Engineering in Deep Neural Networks, Reinforcement Learning in AI, and Advanced Data Visualization Tools (2026).`;
  }

  // 12. Education, Degrees & GPA
  if (
    q.includes('educat') ||
    q.includes('degree') ||
    q.includes('college') ||
    q.includes('university') ||
    q.includes('azrieli') ||
    q.includes('gpa') ||
    q.includes('תואר') ||
    q.includes('השכלה') ||
    q.includes('לימוד') ||
    q.includes('עזריאלי') ||
    q.includes('מכלל') ||
    q.includes('אורט') ||
    q.includes('ציון') ||
    q.includes('ממוצע') ||
    q.includes('טכנאי')
  ) {
    if (isHebrew) {
      return `הרקע האקדמי של נתי כולל:

תואר שני בהנדסת תוכנה עם התמחות בבינה מלאכותית (M.Sc) במכללת עזריאלי להנדסה בירושלים (2025 עד היום), שבו הוא מתמקד ברשתות נוירונים עמוקות, למידת חיזוק ומודלי שפה.

תואר ראשון בהנדסת תוכנה (B.Sc) ממכללת עזריאלי להנדסה (2019 עד 2024), אותו סיים בממוצע 87. ציונים בולטים בתואר: 100 ב-DevOps, 100 בפיתוח אנדרואיד, 90 בפיתוח Web, ו-89 בתכנות מונחה עצמים (OOP).

דיפלומת טכנאי תוכנה ממכללת אורט גבעת רם בירושלים (2011 עד 2012), אותה סיים בהצטיינות בממוצע 93.

בנוסף, הוא בעל הסמכות AI מ-ELEVATION ומצפון מקדוניה.`;
    }
    return `Netanel's educational background includes:

M.Sc. in Software Engineering with an AI Specialization from Azrieli College of Engineering, Jerusalem (2025 to Present), focusing on deep neural networks, reinforcement learning, and autonomous agents.

B.Sc. in Software Engineering from Azrieli College of Engineering (2019 to 2024), graduating with an 87 GPA. Notable coursework: DevOps (100), Android Development (100), Web Development (90), and OOP (89).

Practical Software Technician Degree from Ort Givat Ram College (2011 to 2012) with a 93 GPA.

He also holds recent advanced AI certifications from ELEVATION and North Macedonia.`;
  }

  // 13. Military Experience
  if (
    q.includes('militar') ||
    q.includes('army') ||
    q.includes('idf') ||
    q.includes('hoshen') ||
    q.includes('reserve') ||
    q.includes('צבא') ||
    q.includes('צבאי') ||
    q.includes('מילואים') ||
    q.includes('חושן') ||
    q.includes('מבא') ||
    q.includes('ברזל')
  ) {
    if (isHebrew) {
      return `השירות הצבאי של נתי כולל רקע פיקודי ומבצעי משמעותי במערכות תקשורת ואבטחה:

במילואים: הוא משרת כראש צוות ביחידת חושן-מבא (אוקטובר 2024 עד 2025), עם מעל 400 ימי מילואים במלחמת חרבות ברזל. בתפקיד זה פיקד על צוותים בניהול תשתיות תקשורת מוצפנות קריטיות, נתבי Cisco ו-Juniper, והצפנות Check Point תחת תנאי לחץ מבצעיים.

בשירות הסדיר: שימש כראש צוות תקשורת ביחידת חושן (שירות סדיר מלא, 2012 עד 2015), שם ניהל והקים תשתיות רשת טקטיות, קווי תמסורת רחבי פס ומערכות תמסורת RF וסלולר.`;
    }
    return `Netanel has an extensive operational and military leadership record:

IDF Reservist Team Leader at Unit Hoshen-MABA (Oct 2024 to 2025): Over 400 active duty reserve days during wartime, leading teams managing critical high-availability communication backbones, encrypted data links, Cisco and Juniper enterprise routing, and Check Point security devices under intense operational pressure.

IDF Unit Hoshen Network Team Leader (2012 to 2015, full military service): Led tactical telecom teams, deploying wide-area communication networks and cellular/RF relays.`;
  }

  // 14. Work / Professional Experience
  if (
    q.includes('comm-it') ||
    q.includes('commit') ||
    q.includes('bezeq') ||
    q.includes('refael') ||
    q.includes('elbit') ||
    q.includes('עבודה') ||
    q.includes('עבד') ||
    q.includes('תעסוק') ||
    q.includes('אינטגרטור') ||
    q.includes('רפאל') ||
    q.includes('אלביט') ||
    q.includes('בזק') ||
    q.includes('סקרץ') ||
    q.includes('scratch')
  ) {
    if (isHebrew) {
      return `הניסיון המקצועי של נתי בתעשייה כולל:

בודק תוכנה (QA) ואינטגרטור ב-Comm-IT (שנים 2017 עד 2018): עבד במסגרת פרויקטים ביטחוניים ברפאל (REFAEL Ltd) ובאלביט מערכות (Elbit Systems Ltd) עם סיווג ביטחוני אזרחי 3. הוא פיתח כלי אוטומציה וסקריפטים ב-Python, Java ואנדרואיד, ותפעל וניהל ניתוב ציוד תקשורת והצפנה של Cisco, Juniper ו-Check Point.

טכנאי אינטרנט וטלפוניה בבזק (2016 עד 2017): טיפול בתשתיות תקשורת רחבות פס, סיבים אופטיים, יחידות DSLAM וטלפוניה עסקית.

מורה לתכנות ב-Scratch במסגרת מלגה (2020 עד 2022): לימד ילדים ובני נוער יסודות תכנות, חשיבה לוגית ואלגוריתמיקה.`;
    }
    return `Netanel's industry work experience includes:

QA Engineer & Integrator at Comm-IT (2017 to 2018): Contracted at major defense firms REFAEL Ltd and Elbit Systems Ltd with Civil Security Classification 3. Developed automation tools and scripts in Java, Python, and Android, and operated Cisco, Juniper, and Check Point network routing and encryption equipment.

Internet and Telephony Technician at Bezeq Ltd (2016 to 2017): Handled broadband infrastructure, optical fiber diagnostics, DSLAM units, and business communications.

Scratch Teacher on scholarship (2020 to 2022): Taught programming fundamentals and algorithmic logic to students.`;
  }

  // 15. Comprehensive Background / CV / Resume
  if (
    q.includes('רקע') ||
    q.includes('קורות חיים') ||
    q.includes('קורות החיים') ||
    q.includes('קו"ח') ||
    q.includes('הקו"ח') ||
    q.includes('קו״ח') ||
    q.includes('הקו״ח') ||
    q.includes('רזומה') ||
    q.includes('מי זה נתי') ||
    q.includes('מי הוא') ||
    q.includes('ספר לי על נתי') ||
    q.includes('ספר על נתי') ||
    q.includes('resume') ||
    q.includes('cv') ||
    q.includes('background') ||
    q.includes('about nati')
  ) {
    if (isHebrew) {
      return `נתנאל (נתי) בירהאוז הוא מהנדס תוכנה ומומחה AI מנתניה שמפתח מערכות תוכנה כבר מגיל 15. כרגע הוא לומד לתואר שני בהנדסת תוכנה עם התמחות בבינה מלאכותית ומודלי שפה (LLMs) במכללת עזריאלי.

הוא מביא שילוב מעשי וחזק:
בפיתוח ובינה מלאכותית: בניית סוכני AI אוטונומיים עם LangGraph, ארכיטקטורות RAG, רשתות נוירונים עמוקות, ויישומי Full-Stack מלאים (כמו DataMap ו-EmotionFlow).
בפיקוד ותשתיות רשת: מעל 400 ימי מילואים במלחמת חרבות ברזל כמפקד צוות ביחידת חושן-מבא בניהול רשתות מוצפנות קריטיות, ושירות סדיר מלא כמפקד צוות תקשורת בחושן.
בתעשייה הביטחונית: עבודה בחברת Comm-IT בפרויקטים ביטחוניים עבור רפאל ואלביט מערכות בסיווג אזרחי 3.

הוא אדם חברותי ומנהיג טבעי עם יכולת למידה מהירה ועצמאית שמתאקלם בקלות בכל צוות. תוכל ליצור איתו קשר ישיר במייל nati4455@gmail.com או בטלפון 054-6350098.`;
    }
    return `Netanel (Nati) Birhauz is an AI Software Engineer and Full-Stack Developer who has been writing code since age 15. He is currently pursuing his M.Sc. in Software Engineering with an AI Specialization at Azrieli College of Engineering.

Key highlights:
AI and Full-Stack: Specializes in autonomous AI agents (LangGraph), RAG frameworks, deep neural networks, and modern web platforms like DataMap and EmotionFlow.
Operational Leadership: Over 400 active reserve days during wartime as a Team Leader in IDF Unit Hoshen-MABA managing mission-critical encrypted networks, plus 3 full years as Network Team Leader in Unit Hoshen.
Defense Industry: Worked at Comm-IT on defense systems for REFAEL and Elbit Systems with Civil Security Clearance 3.

He is an extrovert, fast learner, and natural team leader. You can reach him directly at nati4455@gmail.com or 054-6350098.`;
  }

  // 16. Contact & Hiring
  if (
    q.includes('contact') ||
    q.includes('email') ||
    q.includes('phone') ||
    q.includes('reach') ||
    q.includes('hire') ||
    q.includes('hiring') ||
    q.includes('job') ||
    q.includes('מייל') ||
    q.includes('אימייל') ||
    q.includes('טלפון') ||
    q.includes('צור קשר') ||
    q.includes('יצירת קשר') ||
    q.includes('גיוס') ||
    q.includes('ראיון')
  ) {
    if (isHebrew) {
      return `תוכל ליצור קשר ישיר עם נתנאל (נתי) בירהאוז בכל אחת מהדרכים הבאות:

אימייל: nati4455@gmail.com
טלפון: 054-6350098
מיקום: נתניה, ישראל
לינקדאין: linkedin.com/in/netanel-birhauz
גיטהאב: github.com/natiBirhauz

נתי פתוח להזדמנויות מאתגרות בתחומי הנדסת AI, סוכני LLM ופיתוח Full-Stack, וישמח מאוד לשוחח!`;
    }
    return `You can reach Netanel (Nati) Birhauz directly via:

Email: nati4455@gmail.com
Phone: 054-6350098
Location: Netanya, Israel
LinkedIn: linkedin.com/in/netanel-birhauz
GitHub: github.com/natiBirhauz

He is open to exciting opportunities in AI Software Engineering, LLM agents, and Full-Stack development.`;
  }

  // 17. Hobbies & Personality
  if (q.includes('hobb') || q.includes('cook') || q.includes('gaming') || q.includes('space') || q.includes('תחביב') || q.includes('בישול') || q.includes('גיימינג') || q.includes('חלל')) {
    if (isHebrew) {
      return `מחוץ לעולם התכנות והבינה המלאכותית, נתי הוא גיימר נלהב (PlayStation ו-PC), חובב מושבע של אסטרופיזיקה וחקר החלל, ואוהב מאוד את עולם הבישול והקולינריה, שבו הוא ממציא ומפתח מתכונים מקוריים משלו. הוא אדם חברותי ומנהיג טבעי עם אנרגיות מעולות בצוות.`;
    }
    return `Outside of coding, Netanel is an avid gamer on PC and PlayStation, fascinated by astrophysics and space exploration, and a passionate culinary creator who develops his own original gourmet recipes. He is an extrovert who brings great positive energy to engineering teams.`;
  }

  // 18. Intelligent contextual fallback (Hebrew or English)
  const doc = retrievedDocs[0];
  if (doc) {
    if (isHebrew) {
      return `בשמחה! אשמח לספר לך על כך:

${doc.textHe}

אם תרצה שארחיב על נושא מסוים, על פרויקט ספציפי או על הניסיון המקצועי של נתי, אני כאן בשבילך. תוכל גם לפנות לנתי ישירות במייל nati4455@gmail.com או בטלפון 054-6350098.`;
    }
    return `Glad you asked! Here is the relevant context:

${doc.textEn}

Feel free to ask for more details on any specific topic, or reach out to Nati directly at nati4455@gmail.com or 054-6350098.`;
  }

  // 19. Default friendly human response
  if (isHebrew) {
    return `היי! אני Nati-Bot, העוזר האישי של נתנאל (נתי) בירהאוז. אוכל לספר לך על הסטאק הטכנולוגי שלו ב-AI, פרויקטים כמו DataMap ו-EmotionFlow, השירות הצבאי שלו כראש צוות תקשורת, או דרכי יצירת קשר (nati4455@gmail.com). על מה תרצה שנדבר?`;
  }
  return `Hello! I am Nati-Bot, Netanel Birhauz's portfolio assistant. I can tell you about his AI tech stack, projects like DataMap and EmotionFlow, his engineering and military background, or how to contact him directly at nati4455@gmail.com. What would you like to explore?`;
}

function streamLocalResponse(text: string): Response {
  // Strip any accidental asterisks from the output to guarantee clean human tone
  const cleanedText = text.replace(/\*\*/g, '').replace(/\*/g, '');
  const encoder = new TextEncoder();
  const words = cleanedText.split(/(\s+)/);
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

function createOpenAISanitizerTransformer() {
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  let lineBuffer = '';

  return new TransformStream({
    transform(chunk, controller) {
      lineBuffer += decoder.decode(chunk, { stream: true });
      const lines = lineBuffer.split('\n');
      lineBuffer = lines.pop() ?? '';

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line.startsWith('data:')) {
          if (line) controller.enqueue(encoder.encode(line + '\n'));
          continue;
        }
        const data = line.replace(/^data:\s*/, '').trim();
        if (data === '[DONE]') {
          controller.enqueue(encoder.encode('data: [DONE]\n\n'));
          continue;
        }
        try {
          const parsed = JSON.parse(data);
          let content = parsed?.choices?.[0]?.delta?.content;
          if (content) {
            content = content.replace(/\*\*/g, '').replace(/\*/g, '');
            parsed.choices[0].delta.content = content;
            controller.enqueue(encoder.encode(`data: ${JSON.stringify(parsed)}\n\n`));
          } else {
            controller.enqueue(encoder.encode(`data: ${data}\n\n`));
          }
        } catch {
          controller.enqueue(encoder.encode(`data: ${data}\n\n`));
        }
      }
    },
    flush(controller) {
      controller.enqueue(encoder.encode('data: [DONE]\n\n'));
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
      lineBuffer = lines.pop() ?? '';

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line.startsWith('data:')) continue;
        const data = line.replace(/^data:\s*/, '').trim();
        if (!data || data === '[DONE]') continue;
        try {
          const parsed = JSON.parse(data);
          let content = parsed?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (content) {
            // Strip markdown asterisks to guarantee human conversational tone
            content = content.replace(/\*\*/g, '').replace(/\*/g, '');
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
          let content = parsed?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (content) {
            content = content.replace(/\*\*/g, '').replace(/\*/g, '');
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
    const isHebrew = /[\u0590-\u05FF]/.test(query);
    const contextText = retrieved
      .map((r) => `- ${r.title}: ${isHebrew ? r.textHe : r.textEn}`)
      .join('\n');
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

      const modelsToTry = ['gemini-2.0-flash', 'gemini-1.5-flash'];

      for (const model of modelsToTry) {
        try {
          const geminiRes = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse&key=${GEMINI_KEY}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(requestPayload),
              signal: AbortSignal.timeout(8000),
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

    // --- Tier 3: OpenAI Fallback with Real-Time Asterisk Sanitization ---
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
          const transformed = createOpenAISanitizerTransformer();
          res.body.pipeThrough(transformed);
          return new Response(transformed.readable, {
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

    // --- Tier 4: Intelligent Grounded Local Streamer (Guaranteed 100% Uptime, zero asterisks, warm human tone) ---
    const localAnswer = generateLocalAnswer(query, retrieved);
    return streamLocalResponse(localAnswer);

  } catch (err: any) {
    const isHebrew = /[\u0590-\u05FF]/.test(req.headers.get('referer') || '');
    const fallbackAnswer = isHebrew
      ? 'היי! אני Nati-Bot, העוזר של נתי בירהאוז. אם תרצה לשאול על הפרויקטים שלו או ליצור איתו קשר, תוכל לכתוב לו ישירות למייל nati4455@gmail.com או בטלפון 054-6350098.'
      : 'Hello! I am Nati-Bot, Netanel Birhauz\'s assistant. If you would like to discuss technical projects or get in touch with Nati, you can reach him directly at nati4455@gmail.com or 054-6350098.';
    return streamLocalResponse(fallbackAnswer);
  }
}

export const runtime = 'edge';
export const maxDuration = 30;
