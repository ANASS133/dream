function safe(value: string) { return value.replace(/[<>&"']/g, ""); }

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const surah = safe(params.get("surah") || "Quran");
  const range = safe(params.get("range") || "1");
  const reciter = safe(params.get("reciter") || "Quran recitation");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="#020617"/><stop offset=".55" stop-color="#064e3b"/><stop offset="1" stop-color="#083344"/></linearGradient><filter id="s"><feDropShadow dx="0" dy="8" stdDeviation="12" flood-opacity=".6"/></filter></defs><rect width="1280" height="720" fill="url(#g)"/><circle cx="1080" cy="130" r="250" fill="#10b981" opacity=".08"/><path d="M120 155 Q240 90 360 155v245Q240 340 120 400zm240 0Q480 90 600 155v245Q480 340 360 400z" fill="none" stroke="#f5c451" stroke-width="10" filter="url(#s)"/><text x="120" y="500" fill="#6ee7b7" font-family="Arial" font-size="28" font-weight="700" letter-spacing="7">QURAN REFLECTION</text><text x="120" y="575" fill="white" font-family="Arial" font-size="64" font-weight="800">Surah ${surah} · ${range}</text><text x="120" y="630" fill="#cbd5e1" font-family="Arial" font-size="28">Recited by ${reciter}</text></svg>`;
  return new Response(svg, { headers: { "Content-Type": "image/svg+xml", "Content-Disposition": `attachment; filename="quran-thumbnail-${surah.toLowerCase()}.svg"` } });
}
