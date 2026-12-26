import type { Metadata } from "next";
import { Geist, Geist_Mono, Heebo } from "next/font/google";
import "./globals.css";
import Navbar from "./components/Navbar";
import { LangProvider } from "./context/LangContext";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const heebo = Heebo({
  variable: "--font-heebo",
  subsets: ["hebrew", "latin"],
  weight: ["300", "400", "500", "700", "900"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://portfolio-natibirhauz.vercel.app"),
  title: "נתנאל (נתי) בירהאוז | מהנדס AI ומפתח Full-Stack",
  description:
    "הפורטפוליו האינטראקטיבי של נתנאל בירהאוז — סוכני AI אוטונומיים, מערכות RAG, פיתוח Full-Stack, ו-NATI-BOT.",
  openGraph: {
    title: "נתנאל (נתי) בירהאוז | מהנדס AI ומפתח Full-Stack",
    description:
      "סוכני AI אוטונומיים, מערכות RAG, פרויקטי Full-Stack אינטראקטיביים ו-NATI-BOT.",
    type: "website",
    locale: "he_IL",
    images: [{ url: "/Picture.webp", width: 800, height: 800, alt: "Netanel Birhauz" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Netanel (Nati) Birhauz | AI Software Engineer & Full-Stack",
    description: "Autonomous AI agents, RAG pipelines, Full-Stack web apps & NATI-BOT.",
    images: ["/Picture.webp"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="he" dir="rtl" suppressHydrationWarning className="dark">
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `history.scrollRestoration = "manual";`,
          }}
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${heebo.variable} font-sans bg-background text-foreground antialiased min-h-screen selection:bg-emerald-500/20 selection:text-emerald-300`}
      >
        <LangProvider>
          <Navbar />
          <main className="w-full relative min-h-screen">{children}</main>
        </LangProvider>
      </body>
    </html>
  );
}
