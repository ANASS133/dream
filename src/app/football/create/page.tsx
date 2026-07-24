import { FootballFormatPicker } from "@/components/football/format-picker";

export default function FootballCreatePage() {
  return <div className="space-y-8"><header><p className="text-xs font-black uppercase tracking-[0.26em] text-lime-300">Create Reel</p><h1 className="mt-3 text-4xl font-black tracking-tight text-white sm:text-6xl">Choose your format.</h1><p className="mt-4 max-w-2xl text-base leading-7 text-slate-400">Start with a football-native structure, then refine every scene in the shared vertical editor.</p></header><FootballFormatPicker /></div>;
}
