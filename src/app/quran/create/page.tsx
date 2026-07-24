"use client";

import {
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useSearchParams } from "next/navigation";
import type { ChangeEvent } from "react";

import type {
  SurahDetails,
  SurahSummary,
} from "@/lib/quran-types";
import { BackgroundLibrary } from "@/components/background-library";
import type { BackgroundVideo } from "@/lib/background-types";
import {
  DEFAULT_RECITER_ID,
  getReciterAudioUrl,
  isReciterId,
  RECITERS,
  type ReciterId,
} from "@/lib/reciters";
import {
  isTranslationLanguage,
  TRANSLATIONS,
  type TranslationLanguage,
} from "@/lib/translations";
import type { TextPosition } from "@/lib/caption-layout";
import { analyzeAyahTheme } from "@/lib/ayah-themes";
import { createPublishingKit } from "@/lib/reel-metadata";
import { getVisualTemplate, VISUAL_TEMPLATES, type VisualTemplateId } from "@/lib/visual-templates";

const RECITER_STORAGE_KEY = "quran-platform:reciter-id";

function CreateReelContent() {
  const searchParams = useSearchParams();

  const initialSurahParam = searchParams.get("surah");
  const initialFromParam = searchParams.get("from");
  const initialToParam = searchParams.get("to");

  const [surahs, setSurahs] = useState<SurahSummary[]>([]);
  const [selectedSurahNumber, setSelectedSurahNumber] =
    useState<number | null>(null);
  const [surahDetails, setSurahDetails] =
    useState<SurahDetails | null>(null);
  const [fromAyah, setFromAyah] = useState<number | null>(null);
  const [toAyah, setToAyah] = useState<number | null>(null);
  const [selectedReciterId, setSelectedReciterId] = useState<ReciterId>(() => {
    if (typeof window === "undefined") return DEFAULT_RECITER_ID;
    const storedReciterId = window.localStorage.getItem(RECITER_STORAGE_KEY);
    return storedReciterId && isReciterId(storedReciterId)
      ? storedReciterId
      : DEFAULT_RECITER_ID;
  });
  const [arabicFontSize, setArabicFontSize] = useState(60);
  const [showTranslation, setShowTranslation] = useState(true);
  const [translationLanguage, setTranslationLanguage] =
    useState<TranslationLanguage>("en");
  const [textPosition, setTextPosition] = useState<TextPosition>("center");
  const [templateId, setTemplateId] = useState<VisualTemplateId>("cinematic-nature");
  const [textShadow, setTextShadow] = useState(true);
  const [overlayOpacity, setOverlayOpacity] = useState(0.28);
  const [accentColor, setAccentColor] = useState("#6ee7b7");
  const [showPublishingKit, setShowPublishingKit] = useState(false);

  const [selectedBackground, setSelectedBackground] =
    useState<BackgroundVideo | null>(null);

  const [isLoadingSurahs, setIsLoadingSurahs] = useState(true);
  const [isLoadingAyahs, setIsLoadingAyahs] = useState(false);
  const [error, setError] = useState("");

  const [isRendering, setIsRendering] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [previewResult, setPreviewResult] = useState<{
    videoUrl: string;
  } | null>(null);
  const [renderedResult, setRenderedResult] = useState<{
    videoUrl: string;
    outputFilename: string;
  } | null>(null);

  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    async function loadSurahs() {
      try {
        setError("");
        const response = await fetch("/api/quran/surahs");

        if (!response.ok) {
          throw new Error("Unable to load Surahs.");
        }

        const result = (await response.json()) as {
          data: SurahSummary[];
        };
        setSurahs(result.data);
      } catch (requestError) {
        console.error(requestError);
        setError("Could not load the Surah list.");
      } finally {
        setIsLoadingSurahs(false);
      }
    }

    void loadSurahs();
  }, []);

  useEffect(() => {
    const initialSurah = Number(initialSurahParam);
    const requestedFrom = Number(initialFromParam);
    const requestedTo = Number(initialToParam);

    if (
      !Number.isInteger(initialSurah) ||
      initialSurah < 1 ||
      initialSurah > 114
    ) {
      return;
    }

    const controller = new AbortController();

    async function applyTrendSelection() {
      try {
        setIsLoadingAyahs(true);
        setError("");
        setSelectedSurahNumber(initialSurah);

        const response = await fetch(
          `/api/quran/surahs/${initialSurah}?translation=${translationLanguage}`,
          {
            signal: controller.signal,
          },
        );

        if (!response.ok) {
          throw new Error("Unable to load the detected Surah.");
        }

        const result = (await response.json()) as {
          data: SurahDetails;
        };

        const surah = result.data;
        const maximumAyah = surah.numberOfAyahs;

        const safeFrom =
          Number.isInteger(requestedFrom) &&
          requestedFrom >= 1 &&
          requestedFrom <= maximumAyah
            ? requestedFrom
            : 1;

        const safeTo =
          Number.isInteger(requestedTo) &&
          requestedTo >= safeFrom &&
          requestedTo <= maximumAyah
            ? requestedTo
            : safeFrom;

        setSurahDetails(surah);
        setFromAyah(safeFrom);
        setToAyah(safeTo);
      } catch (requestError) {
        if (
          requestError instanceof Error &&
          requestError.name === "AbortError"
        ) {
          return;
        }

        console.error(requestError);
        setError("Could not apply the Quran trend selection.");
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingAyahs(false);
        }
      }
    }

    void applyTrendSelection();

    return () => {
      controller.abort();
    };
  }, [
    initialFromParam,
    initialSurahParam,
    initialToParam,
    translationLanguage,
  ]);

  async function handleSurahChange(event: ChangeEvent<HTMLSelectElement>) {
    const surahNumber = Number(event.target.value);

    setSelectedSurahNumber(surahNumber || null);
    setFromAyah(null);
    setToAyah(null);
    setSurahDetails(null);
    setError("");

    if (!surahNumber) return;

    try {
      setIsLoadingAyahs(true);
      const response = await fetch(
        `/api/quran/surahs/${surahNumber}?translation=${translationLanguage}`,
      );

      if (!response.ok) {
        throw new Error("Unable to load Surah.");
      }

      const result = (await response.json()) as { data: SurahDetails };
      setSurahDetails(result.data);
      setFromAyah(1);
      setToAyah(1);
    } catch (requestError) {
      console.error(requestError);
      setError("Could not load the selected Surah.");
    } finally {
      setIsLoadingAyahs(false);
    }
  }

  function handleFromAyahChange(event: ChangeEvent<HTMLSelectElement>) {
    const fromNum = Number(event.target.value);
    setFromAyah(fromNum);
    if (toAyah === null || toAyah < fromNum) {
      setToAyah(fromNum);
    }
  }

  function handleToAyahChange(event: ChangeEvent<HTMLSelectElement>) {
    const toNum = Number(event.target.value);
    setToAyah(toNum);
  }

  function handleReciterChange(event: ChangeEvent<HTMLSelectElement>) {
    const reciterId = event.target.value;
    if (!isReciterId(reciterId)) return;

    audioRef.current?.pause();
    setIsPlayingAudio(false);
    setSelectedReciterId(reciterId);
    window.localStorage.setItem(RECITER_STORAGE_KEY, reciterId);
  }

  async function handleTranslationLanguageChange(
    event: ChangeEvent<HTMLSelectElement>,
  ) {
    const language = event.target.value;
    if (!isTranslationLanguage(language)) return;

    setTranslationLanguage(language);
    if (!selectedSurahNumber) return;

    try {
      setIsLoadingAyahs(true);
      setError("");
      const response = await fetch(
        `/api/quran/surahs/${selectedSurahNumber}?translation=${language}`,
      );
      if (!response.ok) throw new Error("Unable to load translation.");
      const result = (await response.json()) as { data: SurahDetails };
      setSurahDetails(result.data);
    } catch (requestError) {
      console.error(requestError);
      setError("Could not load the selected translation.");
    } finally {
      setIsLoadingAyahs(false);
    }
  }

  const selectedAyahs = useMemo(() => {
    if (!surahDetails || !fromAyah || !toAyah) return [];
    return surahDetails.ayahs.filter(
      (item) => item.numberInSurah >= fromAyah && item.numberInSurah <= toAyah,
    );
  }, [surahDetails, fromAyah, toAyah]);

  const smartTheme = useMemo(
    () => analyzeAyahTheme(selectedAyahs.map((ayah) => ayah.englishText).join(" ")),
    [selectedAyahs],
  );
  const selectedTemplate = getVisualTemplate(templateId);

  function handleTemplateChange(nextTemplateId: VisualTemplateId) {
    const template = getVisualTemplate(nextTemplateId);
    setTemplateId(nextTemplateId);
    setOverlayOpacity(template.opacity);
    setAccentColor(template.accent);
  }
  const publishingKit = surahDetails && fromAyah && toAyah ? createPublishingKit({
    surahName: surahDetails.englishName,
    fromAyah,
    toAyah,
    reciterName: RECITERS.find((item) => item.id === selectedReciterId)?.displayName ?? selectedReciterId,
    translationLanguage: TRANSLATIONS.find((item) => item.id === translationLanguage)?.displayName ?? translationLanguage,
    theme: smartTheme.label,
  }) : null;

  const previewAyah = selectedAyahs[0];
  const firstAyahGlobalNumber = previewAyah?.number;

  const audioSrc = firstAyahGlobalNumber
    ? getReciterAudioUrl(selectedReciterId, firstAyahGlobalNumber)
    : null;

  function toggleAudio() {
    if (!audioRef.current) return;
    if (isPlayingAudio) {
      audioRef.current.pause();
      setIsPlayingAudio(false);
    } else {
      void audioRef.current.play();
      setIsPlayingAudio(true);
    }
  }

  async function handleGenerateVideo(renderMode: "preview" | "export") {
    if (!surahDetails || !fromAyah || !toAyah || !selectedBackground) return;

    try {
      if (renderMode === "preview") setIsPreviewing(true);
      else setIsRendering(true);
      setError("");
      if (renderMode === "export") setRenderedResult(null);

      const ayahsToRender = selectedAyahs.map((ayah) => ({
        numberInSurah: ayah.numberInSurah,
        globalAyahNumber: ayah.number,
        arabicText: ayah.arabicText,
        englishText: ayah.englishText,
      }));

      console.log(
        "Rendering Ayahs:",
        ayahsToRender.map((ayah) => ayah.numberInSurah),
      );

      const response = await fetch("/api/reels/render", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          backgroundUrl: selectedBackground.videoUrl,
          surahNumber: surahDetails.number,
          surahAyahCount: surahDetails.numberOfAyahs,
          surahName: surahDetails.englishName,
          reciterId: selectedReciterId,
          renderMode,
          arabicFontSize,
          showTranslation,
          translationLanguage,
          textPosition,
          templateId,
          textShadow,
          overlayOpacity,
          accentColor,
          ayahs: ayahsToRender,
        }),
      });

      if (!response.ok) {
        const errResult = await response.json().catch(() => ({}));
        throw new Error(errResult.error ?? "Failed to render video.");
      }

      const blob = await response.blob();
      const downloadUrl = URL.createObjectURL(blob);
      const filename = `${surahDetails.englishName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${selectedReciterId}-${fromAyah}-${toAyah}.mp4`;

      if (renderMode === "preview") {
        if (previewResult) URL.revokeObjectURL(previewResult.videoUrl);
        setPreviewResult({ videoUrl: downloadUrl });
      } else {
        setRenderedResult({
          videoUrl: downloadUrl,
          outputFilename: filename,
        });
      }
    } catch (renderErr) {
      console.error("Render error:", renderErr);
      setError(
        renderErr instanceof Error
          ? renderErr.message
          : "Video rendering failed.",
      );
    } finally {
      if (renderMode === "preview") setIsPreviewing(false);
      else setIsRendering(false);
    }
  }

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 ease-out">
      <header className="border-b border-white/5 pb-8">
        <p className="text-sm font-medium text-emerald-400 uppercase tracking-wider">
          Quran Content Engine
        </p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight text-white">
          Create Reel
        </h1>
        <p className="mt-3 text-slate-400 max-w-xl">
          Select a Surah, Ayah range, and portrait background for your Quran Short.
        </p>
      </header>

      {error ? (
        <div className="mt-6 rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-sm font-medium text-red-400 backdrop-blur-md">
          {error}
        </div>
      ) : null}

      {initialSurahParam ? (
        <div className="mt-6 flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-5 backdrop-blur-md">
          <div>
            <p className="text-sm font-semibold text-emerald-400">
              Trend selection loaded
            </p>
            <p className="mt-1 text-sm text-emerald-300/80">
              Surah and Ayah range were detected from a YouTube video.
              Review them before generating the Reel.
            </p>
          </div>

          <a
            href="/quran/trends"
            className="text-sm font-semibold text-emerald-400 hover:underline hover:text-emerald-300"
          >
            Back to Trends
          </a>
        </div>
      ) : null}

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_420px]">
        <div className="space-y-8">
          <section className="rounded-2xl border border-white/10 bg-white/[0.02] p-6 backdrop-blur-xl shadow-2xl">
            <h2 className="text-xl font-semibold text-white tracking-tight">
              Generator Settings
            </h2>

            <div className="mt-6 space-y-6">
              <div>
                <label htmlFor="template" className="mb-2 block text-sm font-medium text-slate-300">Visual template</label>
                <select id="template" value={templateId} onChange={(event) => handleTemplateChange(event.target.value as VisualTemplateId)} className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3.5 text-white [&>option]:bg-[#0f141f]">
                  {VISUAL_TEMPLATES.map((template) => <option key={template.id} value={template.id}>{template.name}</option>)}
                </select>
              </div>

              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <p className="mb-4 text-sm font-semibold text-white">Fine-tune the look</p>
                <div className="space-y-4">
                  <div>
                    <div className="mb-2 flex items-center justify-between text-sm"><label htmlFor="overlayOpacity" className="text-slate-300">Background darkness</label><span className="font-semibold text-emerald-400">{Math.round(overlayOpacity * 100)}%</span></div>
                    <input id="overlayOpacity" type="range" min="0" max="0.8" step="0.05" value={overlayOpacity} onChange={(event) => setOverlayOpacity(Number(event.target.value))} className="w-full accent-emerald-500" />
                  </div>
                  <div><label htmlFor="accentColor" className="mb-2 block text-sm text-slate-300">Accent color</label><select id="accentColor" value={accentColor} onChange={(event) => setAccentColor(event.target.value)} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-3 text-sm text-white [&>option]:bg-[#0f141f]"><option value="#6ee7b7">Emerald</option><option value="#f5c451">Warm gold</option><option value="#c4b5fd">Lavender</option><option value="#67e8f9">Cyan</option><option value="#f8fafc">Pearl white</option><option value="#fbcfe8">Rose</option></select></div>
                  <label className="flex items-center justify-between rounded-lg border border-white/10 px-3 py-3"><span><span className="block text-sm text-slate-300">Text outline</span><span className="text-xs text-slate-500">Adds even contrast on every side of the text.</span></span><input type="checkbox" checked={textShadow} onChange={(event) => setTextShadow(event.target.checked)} className="h-4 w-4 accent-emerald-500" /></label>
                </div>
              </div>

              <div>
                <label
                  htmlFor="surah"
                  className="mb-2 block text-sm font-medium text-slate-300"
                >
                  Surah
                </label>

                <select
                  id="surah"
                  value={selectedSurahNumber ?? ""}
                  onChange={handleSurahChange}
                  disabled={isLoadingSurahs}
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3.5 text-white outline-none transition-colors focus:border-emerald-500 focus:bg-white/10 focus:ring-1 focus:ring-emerald-500 [&>option]:bg-[#0f141f]"
                >
                  <option value="">
                    {isLoadingSurahs ? "Loading Surahs..." : "Select a Surah"}
                  </option>

                  {surahs.map((surah) => (
                    <option key={surah.number} value={surah.number}>
                      {surah.number}. {surah.englishName} — {surah.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="reciter"
                  className="mb-2 block text-sm font-medium text-slate-300"
                >
                  Reciter
                </label>

                <select
                  id="reciter"
                  value={selectedReciterId}
                  onChange={handleReciterChange}
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3.5 text-white outline-none transition-colors focus:border-emerald-500 focus:bg-white/10 focus:ring-1 focus:ring-emerald-500 [&>option]:bg-[#0f141f]"
                >
                  {RECITERS.map((reciter) => (
                    <option key={reciter.id} value={reciter.id}>
                      {reciter.displayName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="fromAyah"
                    className="mb-2 block text-sm font-medium text-slate-300"
                  >
                    From Ayah
                  </label>

                  <select
                    id="fromAyah"
                    value={fromAyah ?? ""}
                    onChange={handleFromAyahChange}
                    disabled={!surahDetails || isLoadingAyahs}
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3.5 text-white outline-none transition-colors focus:border-emerald-500 focus:bg-white/10 focus:ring-1 focus:ring-emerald-500 disabled:cursor-not-allowed disabled:opacity-40 [&>option]:bg-[#0f141f]"
                  >
                    <option value="">
                      {isLoadingAyahs ? "Loading..." : "Select From"}
                    </option>

                    {surahDetails?.ayahs.map((ayah) => (
                      <option key={ayah.number} value={ayah.numberInSurah}>
                        Ayah {ayah.numberInSurah}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="toAyah"
                    className="mb-2 block text-sm font-medium text-slate-300"
                  >
                    To Ayah
                  </label>

                  <select
                    id="toAyah"
                    value={toAyah ?? ""}
                    onChange={handleToAyahChange}
                    disabled={!surahDetails || !fromAyah || isLoadingAyahs}
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3.5 text-white outline-none transition-colors focus:border-emerald-500 focus:bg-white/10 focus:ring-1 focus:ring-emerald-500 disabled:cursor-not-allowed disabled:opacity-40 [&>option]:bg-[#0f141f]"
                  >
                    <option value="">
                      {isLoadingAyahs ? "Loading..." : "Select To"}
                    </option>

                    {surahDetails?.ayahs
                      .filter(
                        (item) =>
                          fromAyah === null || item.numberInSurah >= fromAyah,
                      )
                      .map((ayah) => (
                        <option key={ayah.number} value={ayah.numberInSurah}>
                          Ayah {ayah.numberInSurah}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label
                    htmlFor="arabicFontSize"
                    className="text-sm font-medium text-slate-300"
                  >
                    Arabic font size
                  </label>
                  <span className="text-sm font-semibold text-emerald-400">
                    {arabicFontSize}px
                  </span>
                </div>
                <input
                  id="arabicFontSize"
                  type="range"
                  min="36"
                  max="150"
                  step="2"
                  value={arabicFontSize}
                  onChange={(event) =>
                    setArabicFontSize(Number(event.target.value))
                  }
                  className="w-full accent-emerald-500"
                />
                <p className="mt-2 text-xs text-slate-500">
                  Long Ayahs shrink automatically to remain inside the 85% safe width.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-3.5">
                  <span className="text-sm font-medium text-slate-300">
                    Show translation
                  </span>
                  <input
                    type="checkbox"
                    checked={showTranslation}
                    onChange={(event) => setShowTranslation(event.target.checked)}
                    className="h-4 w-4 accent-emerald-500"
                  />
                </label>

                <div>
                  <label
                    htmlFor="translationLanguage"
                    className="mb-2 block text-sm font-medium text-slate-300"
                  >
                    Translation language
                  </label>
                  <select
                    id="translationLanguage"
                    value={translationLanguage}
                    onChange={handleTranslationLanguageChange}
                    disabled={!showTranslation || isLoadingAyahs}
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3.5 text-white outline-none focus:border-emerald-500 disabled:opacity-40 [&>option]:bg-[#0f141f]"
                  >
                    {TRANSLATIONS.map((translation) => (
                      <option key={translation.id} value={translation.id}>
                        {translation.displayName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="textPosition"
                  className="mb-2 block text-sm font-medium text-slate-300"
                >
                  Text position
                </label>
                <select
                  id="textPosition"
                  value={textPosition}
                  onChange={(event) =>
                    setTextPosition(event.target.value as TextPosition)
                  }
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3.5 text-white outline-none focus:border-emerald-500 [&>option]:bg-[#0f141f]"
                >
                  <option value="top">Top</option>
                  <option value="center">Center</option>
                  <option value="bottom">Bottom</option>
                </select>
              </div>
            </div>

            <div className="mt-8 border-t border-white/10 pt-8">
            <BackgroundLibrary
              selectedBackground={selectedBackground}
              onSelect={setSelectedBackground}
              suggestedQueries={smartTheme.queries}
              detectedTheme={smartTheme.label}
            />
            </div>
          </section>
        </div>

        <aside className="rounded-2xl border border-white/10 bg-[#050505]/80 p-6 text-white shadow-2xl backdrop-blur-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-6">
              <p className="text-sm font-medium text-emerald-400 uppercase tracking-wider">
                Reel Preview
              </p>

              {fromAyah && toAyah ? (
                <span className="rounded-full bg-emerald-500/20 border border-emerald-500/30 px-3 py-1 text-xs text-emerald-400 font-medium">
                  {fromAyah === toAyah
                    ? `Ayah ${fromAyah}`
                    : `Ayahs ${fromAyah}–${toAyah}`}
                </span>
              ) : null}
            </div>

            <div className="relative aspect-[9/16] w-full max-w-[320px] mx-auto overflow-hidden rounded-2xl border border-white/15 shadow-[0_0_40px_rgba(0,0,0,0.8)] bg-black">
              {previewResult ? (
                <video
                  src={previewResult.videoUrl}
                  controls
                  playsInline
                  className="absolute inset-0 h-full w-full object-cover"
                />
              ) : selectedBackground ? (
                <video
                  key={selectedBackground.id}
                  src={selectedBackground.videoUrl}
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  className="absolute inset-0 h-full w-full object-cover"
                />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-b from-[#050505] via-[#0f141f] to-emerald-950/60" />
              )}

              {!previewResult ? <div className="absolute inset-0" style={{ backgroundColor: selectedTemplate.overlay, opacity: overlayOpacity }} /> : null}

              {!previewResult ? (
              <div className="relative z-10 flex h-full flex-col p-0 text-white">
                {selectedAyahs.length > 0 && surahDetails ? (
                  <>
                    <div className={`flex flex-1 flex-col items-center px-[7.5%] ${
                      textPosition === "top"
                        ? "justify-start pt-16"
                        : textPosition === "bottom"
                          ? "justify-end pb-20"
                          : "justify-center pb-12"
                    }`}>
                      <div className="flex w-full max-w-[85%] flex-col items-center justify-center gap-4 px-4 py-5 font-sans">
                        <p
                          dir="rtl"
                          lang="ar"
                          style={{
                            fontSize: `${Math.max(14, Math.round(arabicFontSize / 3.4))}px`,
                            textShadow: textShadow ? "-1px -1px 2px #000, 1px -1px 2px #000, -1px 1px 2px #000, 1px 1px 2px #000, 0 0 4px #000" : undefined,
                          }}
                          className="max-w-full whitespace-normal break-words text-center leading-[1.6] font-bold text-white"
                        >
                          {previewAyah.arabicText}
                        </p>

                        {showTranslation ? (
                          <p className="max-w-full whitespace-normal break-words text-center text-[11px] leading-snug text-white font-normal" style={{ textShadow: textShadow ? "-1px -1px 2px #000, 1px -1px 2px #000, -1px 1px 2px #000, 1px 1px 2px #000" : undefined }}>
                            {previewAyah.englishText}
                          </p>
                        ) : null}

                        <p className="text-center text-[10.5px]" style={{ color: accentColor, textShadow: textShadow ? "-1px -1px 2px #000, 1px -1px 2px #000, -1px 1px 2px #000, 1px 1px 2px #000" : undefined }}>
                          {surahDetails.englishName} · Ayah {previewAyah.numberInSurah}
                        </p>
                      </div>
                    </div>

                    {audioSrc ? (
                      <div className="absolute bottom-6 left-0 right-0 flex flex-col items-center gap-2">
                        <audio
                          ref={audioRef}
                          src={audioSrc}
                          onEnded={() => setIsPlayingAudio(false)}
                          className="hidden"
                        />

                        <button
                          type="button"
                          onClick={toggleAudio}
                          className="flex items-center gap-2 rounded-full bg-black/40 border border-white/20 px-4 py-2 text-xs font-semibold text-white backdrop-blur-md transition-all hover:bg-emerald-500 hover:border-emerald-500 shadow-xl"
                        >
                          <span>{isPlayingAudio ? "⏸ Pause" : "▶ Listen"}</span>
                        </button>
                      </div>
                    ) : null}
                  </>
                ) : (
                  <div className="flex flex-1 items-center justify-center text-center text-xs text-slate-400 p-6">
                    Select a Surah, Ayah range, and background video to preview your Reel.
                  </div>
                )}
              </div>
              ) : null}
            </div>

            {previewResult ? (
              <button
                type="button"
                onClick={() => {
                  URL.revokeObjectURL(previewResult.videoUrl);
                  setPreviewResult(null);
                }}
                className="mx-auto mt-3 block text-xs font-semibold text-emerald-400 hover:underline"
              >
                Return to live settings preview
              </button>
            ) : null}
          </div>

          <div className="mt-8 border-t border-white/10 pt-6">
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => void handleGenerateVideo("preview")}
                disabled={
                  selectedAyahs.length === 0 ||
                  !selectedBackground ||
                  isPreviewing ||
                  isRendering
                }
                className="w-full rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3.5 text-sm font-bold text-emerald-300 transition hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {isPreviewing ? "Generating..." : "▶ Preview"}
              </button>

              <button
                type="button"
                onClick={() => void handleGenerateVideo("export")}
                disabled={
                  selectedAyahs.length === 0 ||
                  !selectedBackground ||
                  isRendering ||
                  isPreviewing
                }
                className="w-full rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-4 py-3.5 text-sm font-bold text-white shadow-[0_0_20px_rgba(16,185,129,0.3)] transition-all hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {isRendering ? "Exporting..." : "⚡ Export MP4"}
              </button>
            </div>

            {!selectedBackground ? (
              <p className="mt-2.5 text-center text-xs font-medium text-amber-400">
                Select a background video before rendering.
              </p>
            ) : null}

            {renderedResult ? (
              <div className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-center backdrop-blur-md">
                <p className="text-xs font-bold text-emerald-400">
                  ✓ Reel Rendered Successfully!
                </p>
                <a
                  href={renderedResult.videoUrl}
                  download={renderedResult.outputFilename}
                  className="mt-2.5 inline-block rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-600 transition-colors shadow-lg"
                >
                  ⬇ Download MP4 Video ({renderedResult.outputFilename})
                </a>
              </div>
            ) : null}

            {publishingKit ? <div className="mt-4">
              <button type="button" onClick={() => setShowPublishingKit((value) => !value)} className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-semibold text-white">{showPublishingKit ? "Hide" : "Generate"} publishing kit + thumbnail</button>
              {showPublishingKit ? <div className="mt-3 space-y-3 rounded-xl border border-white/10 bg-black/30 p-4 text-xs text-slate-300"><p className="font-semibold text-white">{publishingKit.title}</p><p className="whitespace-pre-wrap">{publishingKit.description}</p><p>{publishingKit.pinnedComment}</p><a href={`/api/reels/thumbnail?surah=${encodeURIComponent(surahDetails?.englishName ?? "Quran")}&range=${fromAyah}-${toAyah}&reciter=${encodeURIComponent(publishingKit.reciterCredit)}`} target="_blank" className="inline-flex rounded-lg bg-cyan-500 px-3 py-2 font-semibold text-white">Download thumbnail SVG</a></div> : null}
            </div> : null}
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function CreateReelPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-8 text-center text-slate-400 backdrop-blur-xl">
          Loading Create Reel...
        </div>
      }
    >
      <CreateReelContent />
    </Suspense>
  );
}
