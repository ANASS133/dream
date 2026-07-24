"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { getStudio, isStudioId, STUDIO_STORAGE_KEY } from "@/lib/studios";

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    const savedStudioId = window.localStorage.getItem(STUDIO_STORAGE_KEY);
    router.replace(getStudio(isStudioId(savedStudioId) ? savedStudioId : "quran").homeHref);
  }, [router]);

  return <main className="flex min-h-screen items-center justify-center bg-[#050505] text-sm text-slate-400">Opening your studio…</main>;
}
