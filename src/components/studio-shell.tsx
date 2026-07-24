"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";

import { StudioSwitcher } from "@/components/studio-switcher";
import { getStudio, STUDIO_STORAGE_KEY } from "@/lib/studios";

type StudioShellProps = {
  studioId: string;
  children: ReactNode;
  footer?: ReactNode;
};

export function StudioShell({ studioId, children, footer }: StudioShellProps) {
  const pathname = usePathname();
  const studio = getStudio(studioId);

  useEffect(() => {
    window.localStorage.setItem(STUDIO_STORAGE_KEY, studio.id);
  }, [studio.id]);

  const navigation = (
    <nav className="flex gap-1.5 overflow-x-auto p-3 md:mt-2 md:block md:space-y-1.5 md:overflow-visible md:p-4">
      {studio.navigation.map((item) => {
        const isActive = pathname === item.href || (item.href !== studio.homeHref && pathname.startsWith(`${item.href}/`));
        return (
          <Link
            key={item.href}
            href={item.href}
            className="group flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-300 md:px-4 md:py-3"
            style={isActive ? { background: "rgba(255,255,255,.1)", color: "white", boxShadow: `inset 2px 0 0 ${studio.theme.accent}` } : { color: "#94a3b8" }}
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg" style={isActive ? { background: studio.theme.accentSoft, color: studio.theme.accent } : { background: "rgba(255,255,255,.05)" }}>
              {item.icon}
            </span>
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="relative min-h-screen overflow-hidden text-slate-200" style={{ background: studio.theme.background }}>
      <div className="pointer-events-none absolute left-40 top-0 h-[420px] w-[800px] rounded-full blur-[130px]" style={{ background: studio.theme.accentSoft }} />
      <div className="pointer-events-none absolute bottom-0 right-0 h-[480px] w-[600px] rounded-full opacity-60 blur-[150px]" style={{ background: studio.theme.secondary }} />

      <aside className="fixed inset-y-0 left-0 z-50 hidden w-64 flex-col border-r border-white/5 bg-black/55 text-slate-300 backdrop-blur-2xl md:flex">
        <div className="flex h-20 items-center border-b border-white/5 px-6"><StudioSwitcher studio={studio} /></div>
        <div className="min-h-0 flex-1 overflow-y-auto">{navigation}</div>
        {footer ? <div className="border-t border-white/5 p-4">{footer}</div> : null}
      </aside>

      <header className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-black/75 backdrop-blur-2xl md:hidden">
        <div className="flex h-17 items-center px-4"><StudioSwitcher studio={studio} /></div>
        {navigation}
      </header>

      <main className="relative z-10 min-h-screen px-4 pb-8 pt-36 sm:px-6 md:ml-64 md:p-8 lg:p-12">
        <div className="mx-auto max-w-7xl">{children}</div>
      </main>
    </div>
  );
}
