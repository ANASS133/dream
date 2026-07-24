import type { ReactNode } from "react";
import { StudioShell } from "@/components/studio-shell";

type QuranLayoutProps = {
  children: ReactNode;
};

export default function QuranLayout({ children }: QuranLayoutProps) {
  return (
    <StudioShell
      studioId="quran"
      footer={
        <div className="rounded-xl border border-white/5 bg-white/5 p-4 backdrop-blur-md">
          <div className="mb-3 flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981]" /><p className="text-sm font-medium text-white">YouTube API</p></div>
          <div className="space-y-2 text-xs"><div className="flex justify-between"><span className="text-slate-400">Public Data</span><span className="text-emerald-400">Ready</span></div><div className="flex justify-between"><span className="text-slate-400">Channel</span><span className="text-amber-400">Disconnected</span></div></div>
        </div>
      }
    >
      {children}
    </StudioShell>
  );
}
