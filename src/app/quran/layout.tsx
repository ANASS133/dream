import type { ReactNode } from "react";
import { QuranSidebar } from "@/components/quran-sidebar";

type QuranLayoutProps = {
  children: ReactNode;
};

export default function QuranLayout({ children }: QuranLayoutProps) {
  return (
    <div className="relative min-h-screen bg-[#050505] text-slate-200 overflow-hidden">
      {/* Decorative atmospheric background elements */}
      <div className="absolute top-0 left-64 w-[800px] h-[400px] bg-emerald-500/10 blur-[120px] rounded-full pointer-events-none"></div>
      <div className="absolute bottom-0 right-0 w-[600px] h-[500px] bg-cyan-500/10 blur-[150px] rounded-full pointer-events-none"></div>
      
      <QuranSidebar />
      <main className="relative z-10 ml-64 min-h-screen p-8 lg:p-12">
        <div className="mx-auto max-w-7xl">{children}</div>
      </main>
    </div>
  );
}
