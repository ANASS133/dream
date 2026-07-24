import Link from "next/link";

const formats = [
  { href: "/football/create/comparison", number: "01", title: "Player Comparison", detail: "Head-to-head stats with a final fan question", duration: "20–35 sec", color: "from-lime-300/20", enabled: true },
  { href: "/football/create/ranking", number: "02", title: "Top 3 / Top 5", detail: "Countdown rankings for players, goals, or transfers", duration: "25–45 sec", color: "from-sky-300/20", enabled: true },
  { href: "/football/create/guess-player", number: "03", title: "Guess the Player", detail: "Interactive clues, countdown, and reveal", duration: "20–30 sec", color: "from-amber-300/20", enabled: true },
  { number: "04", title: "Trend Reel Editor", detail: "Trim, crop, caption, mix, and brand permitted video", duration: "Custom", color: "from-fuchsia-300/20", enabled: false },
] as const;

export function FootballFormatPicker() {
  return <div className="grid gap-5 md:grid-cols-2">{formats.map((format) => {
    const content = <><div className="flex justify-between"><span className="text-xs font-black tracking-widest text-lime-300">{format.number}</span><span className="rounded-full border border-white/10 px-3 py-1 text-xs text-slate-400">{format.duration}</span></div><h2 className="mt-12 text-2xl font-black text-white">{format.title}</h2><p className="mt-3 max-w-sm leading-6 text-slate-400">{format.detail}</p><span className={`mt-8 inline-flex text-sm font-bold ${format.enabled ? "text-lime-300" : "rounded-full bg-white/10 px-3 py-1.5 text-slate-400"}`}>{format.enabled ? "Start format →" : "Coming soon"}</span></>;
    const classes = `group relative overflow-hidden rounded-[1.75rem] border border-white/10 bg-gradient-to-br ${format.color} to-white/[0.025] p-7 transition duration-300 ${format.enabled ? "hover:-translate-y-1 hover:border-lime-300/30" : "cursor-not-allowed opacity-55"}`;
    return format.enabled ? <Link key={format.number} href={format.href} className={classes}>{content}</Link> : <article key={format.number} className={classes}>{content}</article>;
  })}</div>;
}
