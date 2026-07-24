"use client";

import { type FormEvent, useEffect, useState } from "react";

type TrendVideo = {
  videoId: string; title: string; description: string; channelTitle: string;
  publishedAt: string; duration: string; isLive: boolean; viewCount: number;
  likeCount: number; commentCount: number; viewsPerDay: number;
  thumbnailUrl: string; youtubeUrl: string;
};

const countries = [
  ["GB", "United Kingdom"], ["US", "United States"], ["FR", "France"],
  ["DE", "Germany"], ["ES", "Spain"], ["IT", "Italy"], ["BR", "Brazil"],
] as const;

const formatNumber = (value: number) => new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(value);
const formatDate = (value: string) => new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date(value));

export default function FootballTrendsPage() {
  const [videos, setVideos] = useState<TrendVideo[]>([]);
  const [country, setCountry] = useState("GB");
  const [days, setDays] = useState("7");
  const [searchInput, setSearchInput] = useState("football highlights");
  const [activeQuery, setActiveQuery] = useState("football highlights");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function loadVideos() {
      try {
        setIsLoading(true); setError("");
        const params = new URLSearchParams({ country, days, q: activeQuery });
        const response = await fetch(`/api/youtube/football-trends?${params}`, { cache: "no-store", signal: controller.signal });
        const result = (await response.json()) as { data?: TrendVideo[]; error?: string };
        if (!response.ok) throw new Error(result.error ?? "Unable to load football trends.");
        setVideos(result.data ?? []);
      } catch (requestError) {
        if (controller.signal.aborted) return;
        setVideos([]); setError(requestError instanceof Error ? requestError.message : "Unable to load football trends.");
      } finally { if (!controller.signal.aborted) setIsLoading(false); }
    }
    void loadVideos();
    return () => controller.abort();
  }, [country, days, activeQuery]);

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = searchInput.trim();
    if (query) setActiveQuery(query);
  }

  return <div className="space-y-8">
    <header><p className="text-xs font-bold uppercase tracking-[0.26em] text-lime-300">YouTube intelligence</p><h1 className="mt-3 text-4xl font-black tracking-tight text-white sm:text-5xl">Football trends</h1><p className="mt-3 max-w-2xl text-slate-400">Discover fast-growing football videos ranked by recent view velocity.</p></header>

    <form onSubmit={search} className="grid items-end gap-4 rounded-2xl border border-white/10 bg-white/[0.035] p-5 lg:grid-cols-[1fr_190px_160px_auto]">
      <label className="text-sm text-slate-300">Search<input value={searchInput} onChange={(event) => setSearchInput(event.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black/25 px-4 py-3 text-white outline-none focus:border-lime-300/60" placeholder="Champions League, goals..." /></label>
      <label className="text-sm text-slate-300">Market<select value={country} onChange={(event) => setCountry(event.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-[#11170d] px-4 py-3 text-white">{countries.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <label className="text-sm text-slate-300">Period<select value={days} onChange={(event) => setDays(event.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-[#11170d] px-4 py-3 text-white"><option value="1">24 hours</option><option value="7">7 days</option><option value="14">14 days</option><option value="30">30 days</option></select></label>
      <button disabled={isLoading} className="rounded-xl bg-lime-300 px-6 py-3 font-bold text-[#101707] transition hover:bg-lime-200 disabled:opacity-50">{isLoading ? "Scanning…" : "Search"}</button>
    </form>

    {error ? <div className="rounded-xl border border-red-400/25 bg-red-400/10 p-4 text-sm text-red-300">{error}</div> : null}
    <div className="flex items-end justify-between"><div><h2 className="text-xl font-bold text-white">Trending videos</h2><p className="mt-1 text-sm text-lime-300">{isLoading ? "Reading YouTube activity…" : `${videos.length} videos ranked`}</p></div></div>
    {!isLoading && !error && videos.length === 0 ? <div className="rounded-2xl border border-dashed border-white/15 p-14 text-center text-slate-500">No videos found. Try a wider period or another search.</div> : null}
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{videos.map((video, index) => <article key={video.videoId} className="group overflow-hidden rounded-2xl border border-white/10 bg-white/[0.035] transition hover:-translate-y-1 hover:border-lime-300/30">
      <a href={video.youtubeUrl} target="_blank" rel="noreferrer" className="relative block aspect-video overflow-hidden bg-black">
        {/* YouTube thumbnail URLs are returned dynamically by the API. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={video.thumbnailUrl} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        <span className="absolute left-3 top-3 rounded-lg bg-black/75 px-2.5 py-1 text-xs font-bold text-white">#{index + 1}</span>{video.isLive ? <span className="absolute right-3 top-3 rounded-lg bg-red-500 px-2.5 py-1 text-xs font-bold text-white">LIVE</span> : null}<span className="absolute inset-0 flex items-center justify-center bg-black/0 transition group-hover:bg-black/20"><span className="scale-75 rounded-full bg-lime-300 px-4 py-3 text-[#101707] opacity-0 transition group-hover:scale-100 group-hover:opacity-100">▶</span></span>
      </a>
      <div className="p-5"><a href={video.youtubeUrl} target="_blank" rel="noreferrer" className="line-clamp-2 font-bold leading-6 text-white hover:text-lime-300">{video.title}</a><p className="mt-2 text-sm text-slate-400">{video.channelTitle} · {formatDate(video.publishedAt)}</p><div className="mt-4 grid grid-cols-2 gap-2 text-xs"><span className="rounded-lg bg-white/5 px-3 py-2 text-slate-300"><b className="text-white">{formatNumber(video.viewCount)}</b> views</span><span className="rounded-lg bg-lime-300/10 px-3 py-2 text-lime-200"><b>{formatNumber(video.viewsPerDay)}</b> / day</span></div></div>
    </article>)}</div>
  </div>;
}
