"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useState } from "react";

type QuranDetection = {
  detected: boolean;
  surahNumber: number | null;
  surahName: string | null;
  ayahFrom: number | null;
  ayahTo: number | null;
  confidence: number;
  matchedBy: string;
  evidence: string | null;
  needsReview: boolean;
};

type TrendVideo = {
  videoId: string;
  title: string;
  description: string;
  channelTitle: string;
  publishedAt: string;
  duration: string;
  viewCount: number;
  likeCount: number;
  commentCount: number;
  viewsPerDay: number;
  thumbnailUrl: string;
  youtubeUrl: string;
  quranDetection: QuranDetection;
};

type TrendsResponse = {
  data?: TrendVideo[];
  error?: string;
};

const countries = [
  { value: "US", label: "United States" },
  { value: "GB", label: "United Kingdom" },
  { value: "CA", label: "Canada" },
  { value: "AU", label: "Australia" },
  { value: "DE", label: "Germany" },
  { value: "FR", label: "France" },
];

function formatNumber(value: number) {
  return new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(value));
}

export default function QuranTrendsPage() {
  const [videos, setVideos] = useState<TrendVideo[]>([]);
  const [country, setCountry] = useState("US");
  const [days, setDays] = useState("7");
  const [searchInput, setSearchInput] = useState("Quran recitation");
  const [activeQuery, setActiveQuery] = useState("Quran recitation");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadTrends() {
      try {
        setIsLoading(true);
        setError("");

        const params = new URLSearchParams({
          country,
          days,
          q: activeQuery,
        });
        const response = await fetch(`/api/youtube/quran-trends?${params}`, {
          cache: "no-store",
        });
        const result = (await response.json()) as TrendsResponse;

        if (!response.ok) {
          throw new Error(result.error ?? "Unable to load Quran trends.");
        }

        setVideos(result.data ?? []);
      } catch (requestError) {
        console.error(requestError);
        setVideos([]);
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Unable to load Quran trends.",
        );
      } finally {
        setIsLoading(false);
      }
    }

    void loadTrends();
  }, [country, days, activeQuery]);

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = searchInput.trim();
    if (query) setActiveQuery(query);
  }

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 ease-out">
      <header className="border-b border-white/5 pb-8">
        <p className="text-sm font-medium uppercase tracking-wider text-emerald-400">YouTube Research</p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight text-white">Quran Trends</h1>
        <p className="mt-3 max-w-xl text-slate-400">
          Discover trending Quran videos and automatically detect their Surah and Ayah references.
        </p>
      </header>

      <section className="mt-8 rounded-2xl border border-white/10 bg-white/[0.02] p-6 shadow-2xl backdrop-blur-xl">
        <form onSubmit={handleSearch} className="grid items-end gap-5 lg:grid-cols-[1fr_200px_160px_auto]">
          <div>
            <label htmlFor="query" className="mb-2 block text-sm font-medium text-slate-300">Search Query</label>
            <input
              id="query"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Ayatul Kursi, Surah Al Mulk..."
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3.5 text-white outline-none transition-colors placeholder:text-slate-500 focus:border-emerald-500 focus:bg-white/10 focus:ring-1 focus:ring-emerald-500"
            />
          </div>
          <div>
            <label htmlFor="country" className="mb-2 block text-sm font-medium text-slate-300">Search Market</label>
            <select
              id="country"
              value={country}
              onChange={(event) => setCountry(event.target.value)}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3.5 text-white outline-none focus:border-emerald-500 [&>option]:bg-[#0f141f]"
            >
              {countries.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="days" className="mb-2 block text-sm font-medium text-slate-300">Period</label>
            <select
              id="days"
              value={days}
              onChange={(event) => setDays(event.target.value)}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3.5 text-white outline-none focus:border-emerald-500 [&>option]:bg-[#0f141f]"
            >
              <option value="1">Last 24 hours</option>
              <option value="7">Last 7 days</option>
              <option value="14">Last 14 days</option>
              <option value="30">Last 30 days</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={isLoading}
            className="w-full rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-6 py-3.5 font-semibold text-white shadow-[0_0_15px_rgba(16,185,129,0.3)] transition-all hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoading ? "Searching..." : "Search"}
          </button>
        </form>
      </section>

      {error ? (
        <div className="mt-6 rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-sm font-medium text-red-400">{error}</div>
      ) : null}

      <section className="mt-10">
        <div className="mb-6 border-b border-white/5 pb-4">
          <h2 className="text-xl font-semibold tracking-tight text-white">Trending Videos</h2>
          <p className="mt-1 text-sm text-emerald-400/80">
            {isLoading ? "Scanning YouTube data pipeline..." : `${videos.length} exceptional matches found`}
          </p>
        </div>

        {!isLoading && videos.length === 0 && !error ? (
          <div className="rounded-2xl border border-dashed border-white/20 bg-white/5 p-16 text-center text-lg text-slate-400">
            No videos found. Try another keyword or period.
          </div>
        ) : null}

        <div className="grid gap-6">
          {videos.map((video, index) => {
            const detection = video.quranDetection;
            const canCreateReel = detection.detected && detection.surahNumber !== null && detection.ayahFrom !== null && detection.ayahTo !== null;
            const createReelParams = new URLSearchParams();

            if (detection.surahNumber) createReelParams.set("surah", String(detection.surahNumber));
            if (detection.ayahFrom) createReelParams.set("from", String(detection.ayahFrom));
            if (detection.ayahTo) createReelParams.set("to", String(detection.ayahTo));

            return (
              <article
                key={video.videoId}
                className="group grid gap-6 rounded-2xl border border-white/10 bg-white/[0.02] p-6 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:border-white/20 hover:bg-white/[0.04] hover:shadow-[0_10px_40px_rgba(0,0,0,0.5)] lg:grid-cols-[48px_240px_1fr_280px]"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/5 text-xl font-bold text-slate-500 transition-colors group-hover:bg-emerald-500/10 group-hover:text-emerald-400">#{index + 1}</div>
                <a href={video.youtubeUrl} target="_blank" rel="noreferrer" className="relative block overflow-hidden rounded-xl border border-white/10 bg-black shadow-lg">
                  {/* YouTube supplies the thumbnail URL dynamically. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={video.thumbnailUrl} alt={`Thumbnail for ${video.title}`} className="aspect-video h-full w-full object-cover opacity-80 transition duration-500 group-hover:scale-105 group-hover:opacity-100" />
                </a>
                <div className="flex flex-col justify-center">
                  <a href={video.youtubeUrl} target="_blank" rel="noreferrer" className="text-lg font-bold leading-snug text-slate-200 transition-colors hover:text-emerald-400">{video.title}</a>
                  <p className="mt-2 flex items-center gap-2 text-sm font-medium text-slate-400">
                    <span className="text-white">{video.channelTitle}</span><span className="text-slate-600">•</span><span>{formatDate(video.publishedAt)}</span>
                  </p>
                  <div className="mt-5 flex flex-wrap gap-2 text-xs font-medium">
                    <span className="rounded-lg border border-white/5 bg-white/5 px-3 py-1.5 text-slate-300"><b className="text-white">{formatNumber(video.viewCount)}</b> views</span>
                    <span className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3 py-1.5 text-emerald-300"><b className="text-emerald-100">{formatNumber(video.viewsPerDay)}</b> views/day</span>
                    <span className="rounded-lg border border-white/5 bg-white/5 px-3 py-1.5 text-slate-300"><b className="text-white">{formatNumber(video.likeCount)}</b> likes</span>
                  </div>
                </div>

                <div className="flex flex-col rounded-xl border border-white/5 bg-[#050505]/50 p-5 shadow-inner">
                  <p className="text-xs font-bold uppercase tracking-widest text-emerald-500/70">Quran Detection</p>
                  {detection.detected ? (
                    <div className="flex flex-1 flex-col justify-center">
                      <p className="mt-3 text-lg font-bold text-white">{detection.surahName}</p>
                      <p className="mt-1 text-sm font-medium text-slate-400">
                        {detection.ayahFrom !== null
                          ? `Ayah ${detection.ayahFrom}${detection.ayahTo !== detection.ayahFrom && detection.ayahTo !== null ? `–${detection.ayahTo}` : ""}`
                          : "Ayah not detected"}
                      </p>
                      <div className="mt-4 flex items-center justify-between gap-2">
                        <span className={`rounded-md border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ${detection.confidence >= 80 ? "border-emerald-500/20 bg-emerald-500/20 text-emerald-400" : "border-amber-500/20 bg-amber-500/20 text-amber-400"}`}>
                          {detection.confidence}% Confidence
                        </span>
                        {detection.needsReview ? <span className="text-xs font-medium text-amber-500">● Review</span> : null}
                      </div>
                      <Link
                        href={canCreateReel ? `/quran/create?${createReelParams}` : "/quran/create"}
                        className={canCreateReel
                          ? "mt-5 block w-full rounded-lg border border-emerald-500/30 bg-emerald-500/20 px-4 py-2.5 text-center text-sm font-bold text-emerald-400 transition-all hover:bg-emerald-500 hover:text-white"
                          : "mt-5 block w-full rounded-lg border border-white/20 bg-white/5 px-4 py-2.5 text-center text-sm font-bold text-slate-300 transition-all hover:bg-white/10 hover:text-white"}
                      >
                        {canCreateReel ? "Create Reel" : "Select manually"}
                      </Link>
                    </div>
                  ) : (
                    <div className="flex flex-1 flex-col justify-center">
                      <p className="mt-3 text-sm font-medium text-slate-400">No Surah or Ayah explicitly detected.</p>
                      <Link href="/quran/create" className="mt-5 block w-full rounded-lg border border-white/20 bg-white/5 px-4 py-2.5 text-center text-sm font-bold text-slate-300 transition-all hover:bg-white/10 hover:text-white">Select manually</Link>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
