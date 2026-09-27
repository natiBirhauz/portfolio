export interface AgentDoc {
  id: string;
  title: string;
  textEn: string;
  textHe: string;
}

export const AGENT_DOCS: AgentDoc[] = [
  {
    id: 'bio',
    title: 'Identity and Profile',
    textEn: 'Netanel (Nati) Birhauz is an AI Software Engineer and Full-Stack Developer living in Netanya, Israel. He holds an M.Sc. in Software Engineering specializing in AI and LLMs, and has been coding since age 15. You can contact him at nati4455@gmail.com or by phone at 054-6350098.',
    textHe: 'נתנאל (נתי) בירהאוז הוא מהנדס תוכנה ומומחה AI מנתניה. הוא בעל תואר שני בהנדסת תוכנה עם התמחות בבינה מלאכותית ומודלי שפה, ומפתח תוכנה מגיל 15. אפשר ליצור איתו קשר ישיר במייל nati4455@gmail.com או בטלפון 054-6350098.'
  },
  {
    id: 'summary',
    title: 'Professional Summary and Leadership',
    textEn: 'Nati combines practical software engineering in deep neural networks, autonomous AI agents (LangGraph), and full-stack web applications with proven team leadership and infrastructure expertise from his service in IDF Unit Hoshen and Hoshen-MABA.',
    textHe: 'נתי משלב ניסיון מעשי עמוק בפיתוח רשתות נוירונים, סוכני AI אוטונומיים עם LangGraph, ויישומי Full-Stack מודרניים, יחד עם יכולות ניהול והובלת צוותים שהוכחו בשירותו כמפקד צוות ביחידת חושן ובמילואים ביחידת חושן-מבא.'
  },
  {
    id: 'skills',
    title: 'Core Skills and Technology Stack',
    textEn: 'AI and ML: Deep Neural Networks, LLMs, Autonomous AI Agents with LangGraph, Reinforcement Learning, Model Fine-Tuning, PyTorch, TensorFlow, CUDA. Programming Languages: Python, C++, C, Java, CUDA, JavaScript, TypeScript, HTML, CSS, C#. Tools and Cloud: Linux, Git, Firebase, Jira, Vercel, Railway, React, Next.js, FastAPI, Node.js, Docker, DevOps. Networking: Enterprise TCP/IP, Cisco, Juniper, Check Point encryptors, RF systems, Wireshark.',
    textHe: 'בינה מלאכותית: רשתות נוירונים עמוקות, מודלי שפה (LLMs), סוכני AI אוטונומיים עם LangGraph, למידת חיזוק (Reinforcement Learning), כיוונון מודלים, PyTorch, TensorFlow ו-CUDA. שפות תכנות: פייתון, ++C, סי, ג׳אווה, JavaScript, TypeScript, HTML, CSS ו-C#. כלים וענן: Linux, Git, Firebase, Jira, Vercel, Railway, React, Next.js, FastAPI, Node.js, Docker ו-DevOps. תשתיות ורשתות: ניתוב TCP/IP, חומרת Cisco, Juniper, הצפנות Check Point, מערכות RF ו-Wireshark.'
  },
  {
    id: 'education',
    title: 'Education and Academic Achievements',
    textEn: 'M.Sc. in Software Engineering with AI Specialization from Azrieli College of Engineering Jerusalem (2025 to Present). B.Sc. in Software Engineering from Azrieli College of Engineering (2019 to 2024) with an 87 GPA, with grades of 100 in DevOps, 100 in Android, 90 in Web Development, and 89 in OOP. Practical Software Technician Degree from Ort Givat Ram College (2011 to 2012) with a 93 GPA.',
    textHe: 'תואר שני בהנדסת תוכנה עם התמחות ב-AI ממכללת עזריאלי להנדסה בירושלים (2025 עד היום). תואר ראשון בהנדסת תוכנה מעזריאלי (2019 עד 2024) בממוצע 87, כולל 100 ב-DevOps, 100 באנדרואיד, 90 בפיתוח Web, ו-89 במונחה עצמים. דיפלומת טכנאי תוכנה מאורט גבעת רם (2011 עד 2012) בממוצע 93.'
  },
  {
    id: 'certifications',
    title: 'AI Certifications and Training',
    textEn: 'AI for Software Developers Advanced Track from ELEVATION (2026). Machine Learning from Theory to Practice from Faculty of Computer Science and Engineering, North Macedonia (2026). Specialized courses at Azrieli in Deep Neural Networks, Reinforcement Learning in AI, and Advanced Data Visualization Tools.',
    textHe: 'קורס מתקדם לפיתוח AI למפתחי תוכנה מ-ELEVATION (שנת 2026). הסמכת Machine Learning from Theory to Practice מהפקולטה למדעי המחשב בצפון מקדוניה (2026). קורסי התמחות מתקדמים בעזריאלי ברשתות נוירונים עמוקות, למידת חיזוק (RL), וכלי ויזואליזציית נתונים מתקדמים.'
  },
  {
    id: 'military',
    title: 'Military Service in Unit Hoshen and Hoshen-MABA',
    textEn: 'Over 400 active reserve days during wartime as an Operational Team Leader in IDF Unit Hoshen-MABA (Oct 2024 to 2025), managing mission-critical telecom backbones, encrypted routing, and tactical field deployments. Previously served three full years as Network Team Leader in IDF Unit Hoshen (2012 to 2015).',
    textHe: 'מעל 400 ימי מילואים פעילים במלחמת חרבות ברזל כמפקד צוות ביחידת חושן-מבא (אוקטובר 2024 עד 2025), בניהול תשתיות תקשורת מוצפנות קריטיות, נתבי Cisco ו-Juniper והצפנות Check Point תחת לחץ מבצעי. בעבר שירת שלוש שנים מלאות כראש צוות תקשורת ביחידת חושן (2012 עד 2015).'
  },
  {
    id: 'experience-comm-it',
    title: 'Work Experience at Comm-IT with REFAEL and Elbit',
    textEn: 'QA Engineer and Integrator at Comm-IT (2017 to 2018) contracted on defense systems at REFAEL Ltd and Elbit Systems Ltd with Civil Classification 3 clearance. Developed automation tools and scripts in Java, Python, and Android, and operated Cisco, Juniper, and Check Point network and encryption equipment.',
    textHe: 'בודק תוכנה (QA) ואינטגרטור ב-Comm-IT (שנים 2017 עד 2018) בפרויקטים ביטחוניים עבור רפאל (REFAEL) ואלביט מערכות (Elbit Systems) עם סיווג ביטחוני אזרחי 3. פיתח כלי אוטומציה וסקריפטים ב-Python, Java ואנדרואיד, ותפעל ציוד ניתוב והצפנה של Cisco, Juniper ו-Check Point.'
  },
  {
    id: 'experience-bezeq-scratch',
    title: 'Experience at Bezeq and Teaching',
    textEn: 'Internet and Telephony Technician at Bezeq Ltd (2016 to 2017), deploying broadband fiber, DSLAM units, and enterprise telephony. Scratch Teacher on scholarship (2020 to 2022), teaching programming fundamentals and computational logic to students.',
    textHe: 'טכנאי אינטרנט וטלפוניה בבזק (2016 עד 2017) בטיפול בתשתיות סיבים אופטיים, יחידות DSLAM וטלפוניה עסקית. בנוסף שימש כמורה לתכנות ב-Scratch במסגרת מלגה (2020 עד 2022) ולימד ילדים ובני נוער יסודות תכנות וחשיבה לוגית.'
  },
  {
    id: 'datamap',
    title: 'Project DataMap',
    textEn: 'DataMap is a full-stack platform to map, explore, tag, and visualize LLM prompt-response datasets using vector embeddings, semantic clustering, Python, FastAPI, and Next.js. Live at data-map-beta.vercel.app and on GitHub.',
    textHe: 'דאטה מאפ (DataMap) היא מערכת Full-Stack לחקירה, מיפוי סמנטי וויזואליזציה של נתוני Prompt-Response עבור מודלי שפה (LLMs). היא מסייעת לחוקרי בינה מלאכותית לזהות הטיות ופערים במערכי אימון. המערכת בנויה עם פייתון, FastAPI, Next.js, ואלגוריתמי קלאסטרינג.'
  },
  {
    id: 'emotionflow',
    title: 'Project EmotionFlow-LLM',
    textEn: 'EmotionFlow-LLM is an AI creative writing assistant built by Nati using LangGraph and Python that gives users fine-grained control over the emotional tone of text across 8 core emotions in both Hebrew and English.',
    textHe: 'אמושן פלואו (EmotionFlow-LLM) הוא כלי כתיבה יצירתית מבוסס AI שנבנה על ידי נתי עם LangGraph ופייתון. הוא מאפשר לשלוט בגוון הרגשי של טקסטים הנוצרים על ידי מודל שפה לפי 8 רגשות יסוד, בעברית ובאנגלית.'
  },
  {
    id: 'findme-ballstrike',
    title: 'Projects Find Me and BallStrike',
    textEn: 'Find Me (תמצא לי) is an AI search tool predicting consumer prices and product availability across Israel. BallStrike is a fast-paced 3D arcade dodging game developed in Unity using C# featuring custom physics simulations.',
    textHe: 'תמצא לי הוא מנוע חיפוש וחיזוי מבוסס בינה מלאכותית לזיהוי זמינות ומחירים של מוצרים בישראל. בול סטרייק (BallStrike) הוא משחק ארקייד תלת-ממדי מהיר שנבנה במנוע Unity עם C# כחלק מלימודי התואר.'
  },
  {
    id: 'openbars',
    title: 'Project OpenBars (Open)',
    textEn: 'OpenBars (Project Open, GitHub: https://github.com/natiBirhauz/Open, Live: https://open-tawny-mu.vercel.app) is a real-time nightlife and dining discovery platform mapping over 6,000 verified venues across Israel. Built with React 19, Leaflet, Vite, and JavaScript, it features an interactive dark-mode map, live crowd metrics, and 0-40km distance radius filtering.',
    textHe: 'פרויקט OpenBars (פרויקט Open, קוד ב-GitHub ב-https://github.com/natiBirhauz/Open, אתר חי ב-https://open-tawny-mu.vercel.app) הוא פלטפורמת זמן-אמת לגילוי מעל 6,000 מקומות בילוי, ברים, מועדונים ומסעדות בישראל. הפרויקט נבנה עם React 19, Leaflet, Vite, ו-JavaScript, וכולל מפה חשוכה אינטראקטיבית, מדדי עומס חיים וסינון מרחק מדויק.'
  },
  {
    id: 'personality',
    title: 'Personality and Hobbies',
    textEn: 'Nati is an extrovert with natural leadership skills and great energy in team environments. He is an avid gamer on PC and PlayStation, loves space exploration and astrophysics, and enjoys culinary arts, creating his own original gourmet cooking recipes.',
    textHe: 'נתי הוא אדם חברותי ומלא אנרגיה, מנהיג טבעי שמתחבר בקלות לאנשים ומשתלב מעולה בצוותים. מחוץ לעולם התכנות הוא גיימר (PC ו-PlayStation), מתעניין בחלל ואסטרופיזיקה, ואוהב מאוד לבשל ולפתח מתכונים מקוריים.'
  }
];

export default AGENT_DOCS;
