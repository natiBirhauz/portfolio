import type { Metadata } from "next";
import { Geist, Geist_Mono, Heebo } from "next/font/google";
import "./globals.css";
import Navbar from "./components/Navbar";
import { ThemeProvider } from "./context/ThemeContext";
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
  title: "Netanel (Nati) Birhauz | AI Engineer & Software Specialist",
  description: "Interactive Canvas & 2D Low-Poly Portfolio of Netanel (Nati) Birhauz. Showcasing AI agent architectures, RAG frameworks, and software engineering.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className="dark">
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
        <ThemeProvider>
          <LangProvider>
            <Navbar />
            <main className="w-full relative min-h-screen">
              {children}
            </main>
          </LangProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
