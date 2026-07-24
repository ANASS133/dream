"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";

type Detection = { quran: { surahName: string | null; ayahFrom: number | null; ayahTo: number | null; confidence: number; needsReview: boolean }; reciter: { name: string; confidence: number }; translationStyle: { value: string; confidence: number }; textPosition: { value: string; confidence: number }; backgroundMood: { label: string; confidence: number }; media: { duration: number; width: number; height: number }; timingBoundaries: Array<{ ayahNumber: number; startTime: number; endTime: number }>; timingMethod: string; recreateUrl: string | null };

export default function ReelDetectorPage() {
  const [result, setResult] = useState<Detection | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setError(""); setResult(null);
    try {
      const response = await fetch("/api/reels/detect", { method: "POST", body: new FormData(event.currentTarget) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Analysis failed.");
      setResult(data);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Analysis failed."); } finally { setLoading(false); }
  }
  const cards = result ? [
    ["Quran reference", result.quran.surahName ? `${result.quran.surahName} ${result.quran.ayahFrom ?? "?"}–${result.quran.ayahTo ?? "?"}` : "Not confidently detected", result.quran.confidence],
    ["Reciter", result.reciter.name, result.reciter.confidence], ["Translation", result.translationStyle.value, result.translationStyle.confidence],
    ["Text position", result.textPosition.value, result.textPosition.confidence], ["Background mood", result.backgroundMood.label, result.backgroundMood.confidence],
    ["Media", `${result.media.width}×${result.media.height} · ${result.media.duration.toFixed(1)}s`, 100],
  ] : [];
  return <main className="min-h-screen p-8 lg:p-12">
    <div className="mx-auto max-w-5xl"><p className="text-sm font-semibold uppercase tracking-[.25em] text-emerald-400">Quran intelligence</p><h1 className="mt-2 text-4xl font-bold text-white">Reel Detector</h1><p className="mt-3 max-w-2xl text-slate-400">Upload a reel. The detector checks playable media and metadata, then gives confidence scores and editable recreation settings.</p>
      <form onSubmit={submit} className="mt-8 space-y-4 rounded-3xl border border-white/10 bg-white/[.04] p-6"><input required name="file" type="file" accept="video/*" className="block w-full rounded-xl border border-dashed border-white/20 p-8 text-slate-300"/><div className="grid gap-4 md:grid-cols-2"><input name="title" placeholder="Original title (helps detection)" className="rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-white"/><input name="description" placeholder="Description or caption" className="rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-white"/></div><button disabled={loading} className="rounded-xl bg-emerald-500 px-6 py-3 font-semibold text-white disabled:opacity-50">{loading ? "Analyzing…" : "Analyze Reel"}</button></form>
      {error && <p className="mt-4 rounded-xl bg-red-500/10 p-4 text-red-300">{error}</p>}
      {result && <section className="mt-8"><div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{cards.map(([label, value, confidence]) => <div key={String(label)} className="rounded-2xl border border-white/10 bg-white/[.04] p-5"><p className="text-xs uppercase tracking-wider text-slate-500">{label}</p><p className="mt-2 font-semibold text-white">{value}</p><p className="mt-2 text-xs text-emerald-400">{confidence}% confidence</p></div>)}</div>
        <div className="mt-5 rounded-2xl border border-amber-500/20 bg-amber-500/5 p-5"><p className="font-semibold text-amber-200">Timing boundaries</p><p className="mt-1 text-sm text-slate-400">{result.timingMethod}. Exact audio/OCR analysis is not claimed.</p>{result.timingBoundaries.map((item) => <p key={item.ayahNumber} className="mt-2 text-sm text-slate-300">Ayah {item.ayahNumber}: {item.startTime.toFixed(2)}s → {item.endTime.toFixed(2)}s</p>)}</div>
        {result.recreateUrl && <Link href={result.recreateUrl} className="mt-6 inline-flex rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-6 py-3 font-semibold text-white">Recreate this Reel</Link>}
      </section>}
    </div></main>;
}
