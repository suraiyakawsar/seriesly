import type { Metadata } from "next";
import { Fraunces, Inter, JetBrains_Mono } from "next/font/google";
import { ThemeProvider } from "next-themes";
import NextTopLoader from "nextjs-toploader";
import Navbar from "@/components/Navbar";
import { createClient } from "@/lib/supabase/server";
import { ListProvider } from "@/app/context/ListContext";
// @ts-ignore: Allow side-effect CSS import when type declarations are not present
import "./globals.css";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const jbmono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jbmono",
});

export const metadata: Metadata = {
  title: "Serieslybro. — your show tracker",
  description: "Track what you're watching, one episode at a time.",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${fraunces.variable} ${inter.variable} ${jbmono.variable} font-body bg-[var(--bg)] text-[var(--text)] transition-colors`}
      >
        <NextTopLoader
          color="var(--accent)"
          initialPosition={0.08}
          crawlSpeed={200}
          height={3}
          crawl={true}
          showSpinner={false}
          easing="ease"
          speed={200}
        />
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          themes={["light", "dark", "pink"]}
        >
          <Navbar initialUser={user} />
          <main className="max-w-6xl mx-auto px-4 sm:px-6 pb-24">
            <ListProvider> {children}</ListProvider>
          </main>
        </ThemeProvider>
      </body>
    </html>
  );
}
