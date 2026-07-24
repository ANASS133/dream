import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Quran Studio",
  description: "Create, schedule and publish Quran Shorts.",
  icons: { icon: "/branding/quran-studio-logo.png", apple: "/branding/quran-studio-logo.png" },
};

type RootLayoutProps = {
  children: ReactNode;
};

import { Outfit } from "next/font/google";

const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit" });

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="en" className="dark">
      <body className={`${outfit.variable} font-sans bg-[#050505] text-slate-200 antialiased selection:bg-emerald-500/30 selection:text-emerald-200`}>
        {children}
      </body>
    </html>
  );
}
