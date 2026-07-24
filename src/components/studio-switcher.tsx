"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";

import { getNextStudio, STUDIO_STORAGE_KEY, type StudioDefinition } from "@/lib/studios";

export function StudioSwitcher({ studio }: { studio: StudioDefinition }) {
  const router = useRouter();
  const nextStudio = getNextStudio(studio.id);

  function switchStudio() {
    window.localStorage.setItem(STUDIO_STORAGE_KEY, nextStudio.id);
    router.push(nextStudio.homeHref);
  }

  return (
    <button
      type="button"
      onClick={switchStudio}
      title={`Switch to ${nextStudio.name}`}
      aria-label={`Current channel: ${studio.name}. Switch to ${nextStudio.name}`}
      className="group flex min-w-0 items-center gap-3 rounded-xl text-left outline-none transition hover:opacity-90 focus-visible:ring-2"
      style={{ "--tw-ring-color": studio.theme.accent } as React.CSSProperties}
    >
      <span
        className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl text-xl shadow-lg transition-transform duration-300 group-hover:scale-105 group-active:scale-95"
        style={{ background: studio.theme.surface, boxShadow: `0 0 18px ${studio.theme.accentSoft}` }}
      >
        {studio.logo ? (
          <Image src={studio.logo} alt="" width={44} height={44} priority />
        ) : (
          <span aria-hidden>{studio.logoGlyph ?? studio.shortName.slice(0, 1)}</span>
        )}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-base font-bold tracking-wide text-white">{studio.name}</span>
        <span className="block truncate text-[10px] font-medium uppercase tracking-wider" style={{ color: studio.theme.accent }}>
          {studio.tagline}
        </span>
      </span>
      <span className="ml-auto text-xs text-slate-600 transition group-hover:translate-x-0.5 group-hover:text-white" aria-hidden>→</span>
    </button>
  );
}
