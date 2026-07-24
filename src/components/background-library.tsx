"use client";

import {
  FormEvent,
  useEffect,
  useState,
} from "react";

import type {
  BackgroundVideo,
  BackgroundsResponse,
} from "@/lib/background-types";

type BackgroundLibraryProps = {
  selectedBackground: BackgroundVideo | null;
  onSelect: (background: BackgroundVideo) => void;
  suggestedQueries?: string[];
  detectedTheme?: string;
};

const categories = [
  "peaceful nature",
  "ocean sunset",
  "mountains",
  "forest",
  "clouds",
  "rain",
  "desert",
  "mosque",
  "islamic architecture",
];

export function BackgroundLibrary({
  selectedBackground,
  onSelect,
  suggestedQueries = [],
  detectedTheme,
}: BackgroundLibraryProps) {
  const [backgrounds, setBackgrounds] = useState<
    BackgroundVideo[]
  >([]);

  const [searchInput, setSearchInput] =
    useState("peaceful nature");

  const [activeQuery, setActiveQuery] =
    useState("peaceful nature");

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadBackgrounds(query: string) {
    try {
      setIsLoading(true);
      setError("");

      const params = new URLSearchParams({
        q: query,
      });

      const response = await fetch(
        `/api/backgrounds?${params.toString()}`,
        {
          cache: "no-store",
        },
      );

      const result =
        (await response.json()) as BackgroundsResponse;

      if (!response.ok) {
        throw new Error(
          result.error ?? "Unable to load backgrounds.",
        );
      }

      const videos = result.data ?? [];

      setBackgrounds(videos);

      if (videos.length === 0) {
        setError("No portrait videos found.");
      }
    } catch (requestError) {
      console.error(requestError);

      setBackgrounds([]);

      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to load backgrounds.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    // The query is the external search source; each change starts a fresh request.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadBackgrounds(activeQuery);
  }, [activeQuery]);

  function handleSearch(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    const query = searchInput.trim();

    if (!query) {
      return;
    }

    if (query === activeQuery) {
      void loadBackgrounds(query);
      return;
    }

    setActiveQuery(query);
  }

  function selectCategory(category: string) {
    setSearchInput(category);
    setActiveQuery(category);
  }

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-white tracking-tight">
          Background Video
        </h2>

        <p className="mt-1 text-sm text-slate-400">
          Choose a portrait video background for your Quran Short.
        </p>
      </div>

      <form
        onSubmit={handleSearch}
        className="flex gap-3"
      >
        <input
          type="text"
          value={searchInput}
          onChange={(event) =>
            setSearchInput(event.target.value)
          }
          placeholder="Search nature, mosque, ocean..."
          className="min-w-0 flex-1 rounded-xl border border-white/10 bg-white/5 px-4 py-3.5 text-white placeholder-slate-500 outline-none transition-colors focus:border-emerald-500 focus:bg-white/10 focus:ring-1 focus:ring-emerald-500"
        />

        <button
          type="submit"
          disabled={isLoading}
          className="rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-6 py-3.5 text-sm font-semibold text-white shadow-[0_0_15px_rgba(16,185,129,0.3)] transition-all hover:scale-[1.02] hover:shadow-[0_0_25px_rgba(16,185,129,0.5)] disabled:opacity-50 disabled:hover:scale-100"
        >
          {isLoading ? "Searching..." : "Search"}
        </button>
      </form>

      <div className="flex flex-wrap gap-2">
        {suggestedQueries.map((query) => (
          <button key={query} type="button" onClick={() => selectCategory(query)} className="rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3.5 py-1.5 text-xs font-medium text-cyan-300">
            ✦ {detectedTheme ? `${detectedTheme}: ` : ""}{query}
          </button>
        ))}
        {categories.map((category) => (
          <button
            key={category}
            type="button"
            onClick={() => selectCategory(category)}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all duration-300 ${
              activeQuery === category
                ? "border-emerald-500/50 bg-emerald-500/20 text-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.2)]"
                : "border-white/10 bg-white/5 text-slate-400 hover:border-white/20 hover:text-slate-200"
            }`}
          >
            {category}
          </button>
        ))}
      </div>

      {error ? (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm font-medium text-red-400 backdrop-blur-md">
          {error}
        </div>
      ) : null}

      {isLoading ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="aspect-[9/16] animate-pulse rounded-2xl border border-white/5 bg-white/5"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 max-h-[520px] overflow-y-auto pr-1 scrollbar-thin">
          {backgrounds.map((background) => {
            const isSelected =
              selectedBackground?.id === background.id;

            return (
              <article
                key={background.id}
                className={`group overflow-hidden rounded-2xl border transition-all duration-300 ${
                  isSelected
                    ? "border-emerald-500 ring-2 ring-emerald-500/40 shadow-[0_0_20px_rgba(16,185,129,0.3)]"
                    : "border-white/10 bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.04]"
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelect(background)}
                  className="relative block aspect-[9/16] w-full overflow-hidden bg-black"
                >
                  <img
                    src={background.previewImage}
                    alt={`${activeQuery} background`}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />

                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20" />

                  <span className="absolute bottom-3 left-3 rounded-md bg-black/70 backdrop-blur-md px-2.5 py-1 text-[11px] font-medium text-slate-300 border border-white/10">
                    {background.duration}s
                  </span>

                  {isSelected ? (
                    <span className="absolute right-3 top-3 rounded-full bg-emerald-500 px-3 py-1 text-xs font-bold text-white shadow-lg">
                      ✓ Selected
                    </span>
                  ) : (
                    <span className="absolute right-3 top-3 rounded-full bg-black/60 backdrop-blur-md px-3 py-1 text-xs font-medium text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity">
                      Select
                    </span>
                  )}
                </button>

                <div className="p-3 bg-white/[0.01]">
                  <a
                    href={background.pexelsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="block truncate text-xs text-slate-400 hover:text-emerald-400 transition-colors"
                  >
                    Video by {background.photographerName}
                  </a>

                  <p className="mt-1 text-[11px] text-slate-500">
                    {background.width} × {background.height}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="text-xs text-slate-500 border-t border-white/5 pt-4">
        Portrait videos provided by{" "}
        <a
          href="https://www.pexels.com"
          target="_blank"
          rel="noreferrer"
          className="font-semibold text-emerald-400 hover:underline"
        >
          Pexels
        </a>
        .
      </div>
    </section>
  );
}
