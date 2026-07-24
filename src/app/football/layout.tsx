import type { Metadata } from "next";
import type { ReactNode } from "react";

import { StudioShell } from "@/components/studio-shell";

export const metadata: Metadata = {
  title: "Football Studio",
  description: "Create matchday stories, graphics, and football content.",
};

export default function FootballLayout({ children }: { children: ReactNode }) {
  return (
    <StudioShell
      studioId="football"
      footer={
        <div className="rounded-xl border border-lime-400/15 bg-lime-400/5 p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-lime-300">Season workspace</p>
          <div className="mt-3 flex items-center justify-between text-xs"><span className="text-slate-400">Content engine</span><span className="rounded-full bg-lime-300/10 px-2 py-1 text-lime-300">Ready</span></div>
        </div>
      }
    >
      {children}
    </StudioShell>
  );
}
