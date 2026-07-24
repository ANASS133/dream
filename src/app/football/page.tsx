import Link from "next/link";

const quickActions = [
  { title: "Matchday Reel", detail: "Turn a fixture into a vertical story", href: "/football/create", mark: "01" },
  { title: "Lineup Graphic", detail: "Build a clean starting XI announcement", href: "/football/create", mark: "02" },
  { title: "Final Score", detail: "Publish a result while the match is fresh", href: "/football/create", mark: "03" },
];

export default function FootballDashboard() {
  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-[2rem] border border-lime-300/15 bg-[#0d1508]/85 p-7 shadow-2xl sm:p-10 lg:p-12">
        <div className="absolute -right-16 -top-24 h-72 w-72 rounded-full border-[46px] border-lime-300/5" />
        <div className="relative max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[0.28em] text-lime-300">Football Studio</p>
          <h1 className="mt-4 text-4xl font-black leading-[0.95] tracking-[-0.04em] text-white sm:text-6xl">Own the<br /><span className="text-lime-300">matchday moment.</span></h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-slate-300">A focused creative room for fixtures, scores, lineups, highlights, and the stories supporters share.</p>
          <div className="mt-8 flex flex-wrap gap-3"><Link href="/football/create" className="rounded-xl bg-lime-300 px-5 py-3 text-sm font-bold text-[#111a08] transition hover:-translate-y-0.5 hover:bg-lime-200">Create match content</Link><Link href="/football/matches" className="rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/10">Open match center</Link></div>
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between"><div><p className="text-xs font-semibold uppercase tracking-widest text-sky-300">Fast creation</p><h2 className="mt-1 text-2xl font-bold text-white">What are we making?</h2></div><span className="hidden text-xs text-slate-500 sm:block">Built for 9:16, 1:1, and 16:9</span></div>
        <div className="grid gap-4 md:grid-cols-3">{quickActions.map((action) => <Link key={action.title} href={action.href} className="group rounded-2xl border border-white/10 bg-white/[0.035] p-5 transition duration-300 hover:-translate-y-1 hover:border-lime-300/30 hover:bg-lime-300/[0.06]"><div className="flex items-center justify-between"><span className="text-xs font-bold text-lime-300">{action.mark}</span><span className="text-slate-600 transition group-hover:translate-x-1 group-hover:text-lime-300">→</span></div><h3 className="mt-8 text-lg font-bold text-white">{action.title}</h3><p className="mt-2 text-sm leading-6 text-slate-400">{action.detail}</p></Link>)}</div>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="rounded-2xl border border-white/10 bg-black/25 p-6"><div className="flex items-center justify-between"><div><p className="text-xs uppercase tracking-widest text-slate-500">Next fixture</p><h2 className="mt-2 text-xl font-bold text-white">Connect a team to start</h2></div><span className="rounded-full border border-sky-300/20 bg-sky-300/10 px-3 py-1 text-xs text-sky-300">Match center</span></div><div className="mt-8 flex items-center justify-center rounded-xl border border-dashed border-white/10 bg-white/[0.02] py-10 text-center text-sm text-slate-500">Fixtures and live match context will appear here.</div></div>
        <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-sky-400/10 to-lime-300/5 p-6"><p className="text-xs uppercase tracking-widest text-sky-300">Studio pulse</p><p className="mt-4 text-4xl font-black text-white">0</p><p className="mt-1 text-sm text-slate-400">assets published this week</p><Link href="/football/calendar" className="mt-8 inline-flex text-sm font-semibold text-lime-300 hover:text-lime-200">Plan your first campaign →</Link></div>
      </section>
    </div>
  );
}
