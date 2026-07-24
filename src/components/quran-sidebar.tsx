"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";

const navigationItems = [
  { label: "Dashboard", href: "/quran", icon: "◫" },
  { label: "Trends", href: "/quran/trends", icon: "↗" },
  { label: "Create Reel", href: "/quran/create", icon: "+" },
  { label: "Reel Detector", href: "/quran/detector", icon: "◎" },
  { label: "Batch Generator", href: "/quran/batches", icon: "◦" },
  { label: "Calendar", href: "/quran/calendar", icon: "□" },
  { label: "Publications", href: "/quran/publications", icon: "▶" },
  { label: "Settings", href: "/quran/settings", icon: "⚙" },
];

export function QuranSidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed inset-y-0 left-0 w-64 border-r border-white/5 bg-[#050505]/80 backdrop-blur-2xl text-slate-300 z-50">
      <div className="flex h-20 items-center px-6 border-b border-white/5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-xl bg-[#071a17] shadow-[0_0_18px_rgba(16,185,129,0.25)]">
            <Image src="/branding/quran-studio-logo.png" alt="Quran Studio" width={44} height={44} priority />
          </div>
          <div>
            <p className="text-base font-bold text-white tracking-wide">Quran Studio</p>
            <p className="text-[10px] uppercase tracking-wider text-emerald-400 font-medium">Automation</p>
          </div>
        </div>
      </div>

      <nav className="space-y-1.5 p-4 mt-2">
        {navigationItems.map((item) => {
          const isActive = pathname === item.href;
          
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`group flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all duration-300 ${
                isActive 
                  ? "bg-white/10 text-white shadow-[inset_2px_0_0_0_#10b981]" 
                  : "text-slate-400 hover:bg-white/5 hover:text-slate-200"
              }`}
            >
              <span className={`flex h-7 w-7 items-center justify-center rounded-lg transition-colors duration-300 ${
                isActive 
                  ? "bg-emerald-500/20 text-emerald-400" 
                  : "bg-white/5 text-slate-500 group-hover:bg-white/10 group-hover:text-slate-300"
              }`}>
                {item.icon}
              </span>
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="absolute bottom-0 w-full p-4 border-t border-white/5 bg-gradient-to-t from-[#050505] to-transparent">
        <div className="rounded-xl bg-white/5 p-4 border border-white/5 backdrop-blur-md">
          <div className="flex items-center gap-2 mb-3">
            <div className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981]"></div>
            <p className="text-sm font-medium text-white">YouTube API</p>
          </div>
          
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-xs text-slate-400">Public Data</span>
              <span className="text-xs font-medium text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">Ready</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-slate-400">Channel</span>
              <span className="text-xs font-medium text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full">Disconnected</span>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
