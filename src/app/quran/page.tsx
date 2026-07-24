import { redirect } from "next/navigation";

const statistics = [
  { label: "Generated Reels", value: "0", description: "Total rendered videos" },
  { label: "Scheduled", value: "0", description: "Waiting for publication" },
  { label: "Published", value: "0", description: "Published this month" },
  { label: "Total Views", value: "0", description: "YouTube Shorts views" },
];

const recentReels = [
  {
    title: "No reels generated yet",
    reference: "Choose an ayah to create your first reel.",
    status: "Empty",
  },
];

export default function QuranDashboardPage() {
  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700 ease-out">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/5 pb-8">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400 mb-4">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            System Online
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-white">Dashboard</h1>
          <p className="mt-2 text-slate-400 max-w-xl">
            Create, organize and publish breathtaking Quran Shorts using automated data pipelines and rendering.
          </p>
        </div>
        <a
          href="/quran/create"
          className="group relative inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-6 py-3 text-sm font-semibold text-white transition-all duration-300 hover:scale-105 hover:shadow-[0_0_30px_rgba(16,185,129,0.4)] focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 focus:ring-offset-[#050505]"
        >
          <span>Create Reel</span>
          <span className="transition-transform group-hover:translate-x-1">→</span>
        </a>
      </header>

      <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {statistics.map((statistic, index) => (
          <article 
            key={statistic.label} 
            className="group relative overflow-hidden rounded-2xl border border-white/5 bg-white/[0.02] p-6 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:bg-white/[0.04] hover:shadow-[0_8px_30px_rgba(0,0,0,0.4)] hover:border-white/10"
            style={{ animationDelay: `${index * 100}ms` }}
          >
            <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"></div>
            <p className="text-sm font-medium text-slate-400">{statistic.label}</p>
            <p className="mt-3 text-4xl font-bold text-white tracking-tight">{statistic.value}</p>
            <p className="mt-2 text-xs text-slate-500">{statistic.description}</p>
          </article>
        ))}
      </section>

      <section className="rounded-2xl border border-white/5 bg-white/[0.02] backdrop-blur-xl overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/5 px-6 py-5 bg-white/[0.01]">
          <div>
            <h2 className="font-semibold text-white">Recent Reels</h2>
            <p className="mt-1 text-sm text-slate-400">Latest generated Quran videos in the pipeline.</p>
          </div>
          <a href="/quran/publications" className="text-sm font-medium text-emerald-400 hover:text-emerald-300 transition-colors hover:underline underline-offset-4">
            View all
          </a>
        </div>
        <div className="p-6">
          {recentReels.map((reel) => (
            <div 
              key={reel.title} 
              className="group flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-dashed border-white/10 bg-white/[0.01] p-6 transition-all duration-300 hover:border-emerald-500/30 hover:bg-white/[0.03]"
            >
              <div>
                <p className="font-medium text-white group-hover:text-emerald-50">{reel.title}</p>
                <p className="mt-1 text-sm text-slate-400">{reel.reference}</p>
              </div>
              <span className="inline-flex rounded-full border border-slate-700 bg-slate-800/50 px-3 py-1 text-xs font-medium text-slate-300">
                {reel.status}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
