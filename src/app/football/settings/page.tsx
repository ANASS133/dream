"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

type Status = { configured: boolean; connected: boolean; uploadEnabled: boolean; uploadPermissionLabel: string; channel: null | { id: string; title: string; thumbnailUrl: string; subscriberCount: number; videoCount: number } };
const compact = (value: number) => new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(value);

function FootballSettingsContent() {
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<Status | null>(null);
  const [disconnecting, setDisconnecting] = useState(false);

  useEffect(() => { void fetch("/api/youtube/oauth/status", { cache: "no-store" }).then((response) => response.json()).then(setStatus); }, []);
  async function disconnect() { setDisconnecting(true); await fetch("/api/youtube/oauth/disconnect", { method: "POST" }); setStatus((current) => current ? { ...current, connected: false, channel: null } : current); setDisconnecting(false); }

  const message = searchParams.get("youtube");
  return <div className="mx-auto max-w-4xl space-y-8">
    <header><p className="text-xs font-bold uppercase tracking-[0.25em] text-lime-300">Football Studio</p><h1 className="mt-3 text-4xl font-black text-white">Settings</h1><p className="mt-2 text-slate-400">Connect services and configure your football content workspace.</p></header>
    {message === "failed" || message === "invalid-state" ? <div className="rounded-xl border border-red-400/25 bg-red-400/10 p-4 text-sm text-red-300">YouTube could not be connected. Please try again.</div> : null}
    {message === "connected" ? <div className="rounded-xl border border-lime-300/25 bg-lime-300/10 p-4 text-sm text-lime-200">Your YouTube channel is connected.</div> : null}
    {message === "missing-upload-scope" ? <div className="rounded-xl border border-amber-300/25 bg-amber-300/10 p-4 text-sm text-amber-200">The channel was connected, but Google did not grant upload permission. Reconnect to enable uploads.</div> : null}
    <section className="rounded-[1.75rem] border border-white/10 bg-white/[0.035] p-6 sm:p-8">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between"><div><div className="flex items-center gap-3"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-500 text-xl text-white">▶</span><div><h2 className="text-xl font-bold text-white">YouTube channel</h2><p className="text-sm text-slate-400">YouTube publishing connection</p></div></div><p className="mt-5 max-w-xl text-sm leading-6 text-slate-400">Football Studio can read channel information and upload videos. It cannot edit or delete existing videos.</p></div>
      {!status ? <span className="text-sm text-slate-500">Checking…</span> : status.connected && status.channel ? <button onClick={() => void disconnect()} disabled={disconnecting} className="rounded-xl border border-red-400/25 px-4 py-2.5 text-sm font-semibold text-red-300 hover:bg-red-400/10 disabled:opacity-50">{disconnecting ? "Disconnecting…" : "Disconnect"}</button> : <a href="/api/youtube/oauth/connect" className="shrink-0 rounded-xl bg-lime-300 px-5 py-3 text-sm font-bold text-[#101707] hover:bg-lime-200">Connect YouTube</a>}</div>
      {status?.connected && status.channel ? <div className="mt-7 flex items-center gap-4 rounded-2xl border border-lime-300/15 bg-lime-300/[0.06] p-4">
        {/* Remote Google avatar. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={status.channel.thumbnailUrl} alt="" className="h-14 w-14 rounded-full bg-black object-cover" />
        <div className="min-w-0"><p className="truncate font-bold text-white">{status.channel.title}</p><p className="mt-1 text-xs text-slate-400">{compact(status.channel.subscriberCount)} subscribers · {compact(status.channel.videoCount)} videos</p></div><div className="ml-auto flex flex-col items-end gap-2"><span className="rounded-full bg-lime-300/10 px-3 py-1 text-xs font-semibold text-lime-300">Connected</span>{status.uploadEnabled ? <span className="rounded-full bg-sky-300/10 px-3 py-1 text-xs font-semibold text-sky-300">Upload permission enabled</span> : <a href="/api/youtube/oauth/connect" className="rounded-full bg-amber-300/10 px-3 py-1 text-xs font-semibold text-amber-300 hover:bg-amber-300/20">Reconnect to enable uploads</a>}</div></div> : null}
      {status && !status.configured ? <div className="mt-6 rounded-xl border border-amber-300/20 bg-amber-300/10 p-4 text-sm text-amber-200">Add YOUTUBE_CLIENT_ID and YOUTUBE_CLIENT_SECRET to the server environment, then register the callback URL shown in the setup instructions.</div> : null}
    </section>
  </div>;
}

export default function FootballSettingsPage() {
  return <Suspense fallback={<div className="rounded-2xl border border-white/10 p-8 text-slate-400">Loading settings…</div>}><FootballSettingsContent /></Suspense>;
}
