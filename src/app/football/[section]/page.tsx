import Link from "next/link";
import { notFound } from "next/navigation";

import { getStudio } from "@/lib/studios";

export function generateStaticParams() {
  return getStudio("football").navigation
    .map((item) => item.href.split("/").at(-1))
    .filter((section): section is string => Boolean(section) && section !== "football" && section !== "trends" && section !== "settings" && section !== "create")
    .map((section) => ({ section }));
}

export default async function FootballSectionPage({ params }: PageProps<"/football/[section]">) {
  const { section } = await params;
  const studio = getStudio("football");
  const item = studio.navigation.find((entry) => entry.href === `/football/${section}`);
  if (!item) notFound();

  return (
    <div className="mx-auto max-w-5xl">
      <p className="text-xs font-bold uppercase tracking-[0.25em] text-lime-300">Football Studio</p>
      <div className="mt-4 flex items-start gap-4"><span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-lime-300/10 text-xl text-lime-300">{item.icon}</span><div><h1 className="text-4xl font-black tracking-tight text-white">{item.label}</h1><p className="mt-2 text-slate-400">{item.description ?? "A dedicated Football Studio workspace."}</p></div></div>
      <section className="mt-10 overflow-hidden rounded-[1.75rem] border border-white/10 bg-white/[0.035] p-8 sm:p-12"><div className="h-1 w-20 rounded-full bg-gradient-to-r from-lime-300 to-sky-400" /><h2 className="mt-8 text-2xl font-bold text-white">Workspace ready for the next module</h2><p className="mt-3 max-w-2xl leading-7 text-slate-400">This channel has its own route and layout, so this feature can evolve independently without changing Quran Studio or future channels.</p><Link href="/football" className="mt-8 inline-flex rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-semibold text-white hover:bg-white/10">Back to Clubhouse</Link></section>
    </div>
  );
}
