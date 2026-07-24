import type { SurahSummary } from "@/lib/quran-types";

export type QuranDetectorInput = {
  title: string;
  description?: string;
  tags?: string[];
};

export type QuranDetectionMethod =
  | "numeric-reference"
  | "famous-reference"
  | "surah-and-ayah"
  | "full-surah"
  | "surah-name"
  | "none";

export type QuranDetectionResult = {
  detected: boolean;
  surahNumber: number | null;
  surahName: string | null;
  ayahFrom: number | null;
  ayahTo: number | null;
  confidence: number;
  matchedBy: QuranDetectionMethod;
  evidence: string | null;
  needsReview: boolean;
};

type AyahRange = {
  from: number;
  to: number;
  kind: "range" | "full";
  evidence: string;
};

const ARABIC_DIACRITICS =
  /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g;

const LATIN_DIACRITICS = /[\u0300-\u036f]/g;

const MANUAL_SURAH_ALIASES: Partial<Record<number, string[]>> = {
  1: ["fatiha", "fatihah"],
  2: ["baqarah", "baqara"],
  3: ["aal imran", "al imran", "ali imran"],
  18: ["kahf"],
  19: ["maryam"],
  20: ["taha", "ta ha"],
  36: ["yasin", "ya sin", "ya seen"],
  55: ["rahman"],
  56: ["waqiah", "waqia", "waqiah"],
  59: ["hashr"],
  67: ["mulk"],
  78: ["naba"],
  87: ["ala", "al ala"],
  93: ["duha", "dhuha", "ad duha"],
  94: ["inshirah", "sharh", "alam nashrah"],
  97: ["qadr", "laylatul qadr"],
  99: ["zalzalah", "zilzal"],
  103: ["asr"],
  108: ["kawthar", "kauthar", "kausar"],
  109: ["kafirun", "kaafiroon"],
  112: ["ikhlas"],
  113: ["falaq"],
  114: ["nas", "naas"],
};

const FAMOUS_REFERENCES = [
  {
    patterns: [
      "ayatul kursi",
      "ayat al kursi",
      "ayathul kursi",
      "throne verse",
      "ايه الكرسي",
    ],
    surahNumber: 2,
    ayahFrom: 255,
    ayahTo: 255,
  },
  {
    patterns: [
      "amanar rasul",
      "amana rasulu",
      "aamana rasulu",
      "aamanar rasool",
    ],
    surahNumber: 2,
    ayahFrom: 285,
    ayahTo: 286,
  },
];

const NUMBER_WORDS: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
};

const COUNT_PATTERN =
  "\\d{1,3}|one|two|three|four|five|six|seven|eight|nine|ten";

function convertArabicDigits(value: string): string {
  const digits: Record<string, string> = {
    "٠": "0",
    "١": "1",
    "٢": "2",
    "٣": "3",
    "٤": "4",
    "٥": "5",
    "٦": "6",
    "٧": "7",
    "٨": "8",
    "٩": "9",
    "۰": "0",
    "۱": "1",
    "۲": "2",
    "۳": "3",
    "۴": "4",
    "۵": "5",
    "۶": "6",
    "۷": "7",
    "۸": "8",
    "۹": "9",
  };

  return value.replace(
    /[٠-٩۰-۹]/g,
    (digit) => digits[digit] ?? digit,
  );
}

function normalizeArabicLetters(value: string): string {
  return value
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/ة/g, "ه");
}

function normalizeText(value: string): string {
  return normalizeArabicLetters(
    convertArabicDigits(value)
      .normalize("NFKD")
      .replace(LATIN_DIACRITICS, "")
      .replace(ARABIC_DIACRITICS, "")
      .toLowerCase(),
  )
    .replace(
      /[-–—_/\\|()[\]{}:;,.!?'"`~@#$%^&*+=<>،؛؟]/g,
      " ",
    )
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeForRegex(value: string): string {
  return normalizeArabicLetters(
    convertArabicDigits(value)
      .normalize("NFKD")
      .replace(LATIN_DIACRITICS, "")
      .replace(ARABIC_DIACRITICS, "")
      .toLowerCase(),
  );
}

function looseTransliteration(value: string): string {
  return value
    .replace(
      /\b(?:al|an|ar|as|ash|at|az|ad|adh)\b/g,
      " ",
    )
    .replace(/dh/g, "d")
    .replace(/th/g, "t")
    .replace(/aa+/g, "a")
    .replace(/ee+/g, "i")
    .replace(/oo+/g, "u")
    .replace(/\s+/g, " ")
    .trim();
}

function hasPhrase(text: string, phrase: string): boolean {
  if (!phrase) {
    return false;
  }

  return ` ${text} `.includes(` ${phrase} `);
}

function stripLatinArticle(value: string): string {
  return value.replace(
    /^(?:al|an|ar|as|ash|at|az|ad|adh)\s+/,
    "",
  );
}

function getSurahAliases(surah: SurahSummary): string[] {
  const aliases = new Set<string>();

  const englishName = normalizeText(surah.englishName);
  const englishWithoutArticle = stripLatinArticle(englishName);

  const arabicName = normalizeText(surah.name).replace(
    /^سوره\s+/,
    "",
  );

  aliases.add(englishName);
  aliases.add(englishWithoutArticle);
  aliases.add(arabicName);

  if (arabicName.startsWith("ال") && arabicName.length > 6) {
    aliases.add(arabicName.slice(2));
  }

  for (const alias of MANUAL_SURAH_ALIASES[surah.number] ?? []) {
    aliases.add(normalizeText(alias));
  }

  return [...aliases].filter((alias) => alias.length >= 3);
}

function findSurah(
  text: string,
  surahs: SurahSummary[],
): SurahSummary | null {
  const normalizedText = normalizeText(text);
  const looseText = looseTransliteration(normalizedText);

  const candidates = surahs
    .flatMap((surah) =>
      getSurahAliases(surah).map((alias) => ({
        surah,
        alias,
        looseAlias: looseTransliteration(alias),
      })),
    )
    .sort(
      (first, second) =>
        second.alias.length - first.alias.length,
    );

  for (const candidate of candidates) {
    if (hasPhrase(normalizedText, candidate.alias)) {
      return candidate.surah;
    }

    if (
      candidate.looseAlias.length >= 4 &&
      hasPhrase(looseText, candidate.looseAlias)
    ) {
      return candidate.surah;
    }
  }

  return null;
}

function validateRange(
  surah: SurahSummary,
  from: number,
  to: number,
): boolean {
  return (
    Number.isInteger(from) &&
    Number.isInteger(to) &&
    from >= 1 &&
    to >= from &&
    to <= surah.numberOfAyahs
  );
}

function parseCount(value: string): number | null {
  const numericValue = Number(value);

  if (Number.isInteger(numericValue) && numericValue > 0) {
    return numericValue;
  }

  return NUMBER_WORDS[value.toLowerCase()] ?? null;
}

function findFamousReference(
  text: string,
  surahs: SurahSummary[],
): QuranDetectionResult | null {
  const normalizedText = normalizeText(text);

  for (const reference of FAMOUS_REFERENCES) {
    const matchedPattern = reference.patterns.find((pattern) =>
      hasPhrase(normalizedText, normalizeText(pattern)),
    );

    if (!matchedPattern) {
      continue;
    }

    const surah = surahs.find(
      (item) => item.number === reference.surahNumber,
    );

    if (!surah) {
      continue;
    }

    return {
      detected: true,
      surahNumber: surah.number,
      surahName: surah.englishName,
      ayahFrom: reference.ayahFrom,
      ayahTo: reference.ayahTo,
      confidence: 98,
      matchedBy: "famous-reference",
      evidence: matchedPattern,
      needsReview: false,
    };
  }

  return null;
}

function findNumericReference(
  text: string,
  surahs: SurahSummary[],
  knownSurahNumber: number | null,
  strictContext: boolean,
): QuranDetectionResult | null {
  const normalizedText = normalizeForRegex(text);

  const referencePattern =
    /(\d{1,3})\s*[:：]\s*(\d{1,3})(?:\s*(?:-|–|—|to|through|الى)\s*(\d{1,3}))?/giu;

  for (const match of normalizedText.matchAll(referencePattern)) {
    const surahNumber = Number(match[1]);
    const ayahFrom = Number(match[2]);
    const ayahTo = Number(match[3] ?? match[2]);

    const surah = surahs.find(
      (item) => item.number === surahNumber,
    );

    if (!surah || !validateRange(surah, ayahFrom, ayahTo)) {
      continue;
    }

    const matchIndex = match.index ?? 0;

    const context = normalizeText(
      normalizedText.slice(
        Math.max(0, matchIndex - 30),
        matchIndex + match[0].length + 30,
      ),
    );

    const hasQuranContext =
      /\b(quran|surah|sura|chapter|ayah|ayat|verse|verses)\b/u.test(
        context,
      ) ||
      /(قران|سوره|ايه|ايات)/u.test(context);

    const matchesKnownSurah =
      knownSurahNumber === surahNumber;

    if (
      strictContext &&
      !hasQuranContext
    ) {
      continue;
    }

    if (
      !strictContext &&
      !hasQuranContext &&
      !matchesKnownSurah &&
      ayahTo <= 59
    ) {
      continue;
    }

    return {
      detected: true,
      surahNumber,
      surahName: surah.englishName,
      ayahFrom,
      ayahTo,
      confidence: hasQuranContext ? 100 : 95,
      matchedBy: "numeric-reference",
      evidence: match[0],
      needsReview: false,
    };
  }

  return null;
}

function extractAyahRange(
  text: string,
  surah: SurahSummary,
): AyahRange | null {
  const normalizedText = normalizeForRegex(text);

  const directRangePattern =
    /(?:from\s+)?(?:ayah|ayahs|ayat|verse|verses|ايه|ايات|الايه|الايات)\s*(\d{1,3})(?:\s*(?:-|–|—|to|through|الى)\s*(\d{1,3}))?/iu;

  const directRangeMatch = normalizedText.match(
    directRangePattern,
  );

  if (directRangeMatch) {
    const from = Number(directRangeMatch[1]);
    const to = Number(
      directRangeMatch[2] ?? directRangeMatch[1],
    );

    if (validateRange(surah, from, to)) {
      return {
        from,
        to,
        kind: "range",
        evidence: directRangeMatch[0],
      };
    }
  }

  const firstPattern = new RegExp(
    `(?:first|اول)\\s+(${COUNT_PATTERN})\\s+(?:ayahs?|ayat|verses?|ايات)`,
    "iu",
  );

  const firstMatch = normalizedText.match(firstPattern);

  if (firstMatch) {
    const count = parseCount(firstMatch[1]);

    if (
      count &&
      validateRange(surah, 1, count)
    ) {
      return {
        from: 1,
        to: count,
        kind: "range",
        evidence: firstMatch[0],
      };
    }
  }

  const lastPattern = new RegExp(
    `(?:last|اخر)\\s+(${COUNT_PATTERN})\\s+(?:ayahs?|ayat|verses?|ايات)`,
    "iu",
  );

  const lastMatch = normalizedText.match(lastPattern);

  if (lastMatch) {
    const count = parseCount(lastMatch[1]);

    if (count && count <= surah.numberOfAyahs) {
      return {
        from: surah.numberOfAyahs - count + 1,
        to: surah.numberOfAyahs,
        kind: "range",
        evidence: lastMatch[0],
      };
    }
  }

  const lastSingleVersePattern =
    /(?:last|اخر)\s+(?:ayah|verse|ايه)/iu;

  if (lastSingleVersePattern.test(normalizedText)) {
    return {
      from: surah.numberOfAyahs,
      to: surah.numberOfAyahs,
      kind: "range",
      evidence: "last verse",
    };
  }

  const fullSurahPattern =
    /(?:full|complete|entire)\s+(?:surah|sura)|سوره\s+كامله/iu;

  if (fullSurahPattern.test(normalizedText)) {
    return {
      from: 1,
      to: surah.numberOfAyahs,
      kind: "full",
      evidence: "full surah",
    };
  }

  return null;
}

export function detectQuranReference(
  input: QuranDetectorInput,
  surahs: SurahSummary[],
): QuranDetectionResult {
  const title = input.title ?? "";
  const metadata = [
    input.title,
    input.description ?? "",
    ...(input.tags ?? []),
  ].join(" ");

  const famousReference = findFamousReference(
    metadata,
    surahs,
  );

  if (famousReference) {
    return famousReference;
  }

  const titleSurah = findSurah(title, surahs);
  const metadataSurah =
    titleSurah ?? findSurah(metadata, surahs);

  const numericTitleReference = findNumericReference(
    title,
    surahs,
    metadataSurah?.number ?? null,
    false,
  );

  if (numericTitleReference) {
    return numericTitleReference;
  }

  const numericMetadataReference = findNumericReference(
    metadata,
    surahs,
    metadataSurah?.number ?? null,
    true,
  );

  if (numericMetadataReference) {
    return numericMetadataReference;
  }

  if (!metadataSurah) {
    return {
      detected: false,
      surahNumber: null,
      surahName: null,
      ayahFrom: null,
      ayahTo: null,
      confidence: 0,
      matchedBy: "none",
      evidence: null,
      needsReview: true,
    };
  }

  const titleRange = extractAyahRange(
    title,
    metadataSurah,
  );

  const metadataRange =
    titleRange ?? extractAyahRange(metadata, metadataSurah);

  if (metadataRange) {
    const isFullSurah = metadataRange.kind === "full";

    return {
      detected: true,
      surahNumber: metadataSurah.number,
      surahName: metadataSurah.englishName,
      ayahFrom: metadataRange.from,
      ayahTo: metadataRange.to,
      confidence: isFullSurah
        ? 90
        : titleRange
          ? 95
          : 88,
      matchedBy: isFullSurah
        ? "full-surah"
        : "surah-and-ayah",
      evidence: metadataRange.evidence,
      needsReview: false,
    };
  }

  return {
    detected: true,
    surahNumber: metadataSurah.number,
    surahName: metadataSurah.englishName,
    ayahFrom: null,
    ayahTo: null,
    confidence: titleSurah ? 65 : 55,
    matchedBy: "surah-name",
    evidence: metadataSurah.englishName,
    needsReview: true,
  };
}

export type AudioDetectorInput = {
  transcription: string;
};

export function detectFromAudio(
  input: AudioDetectorInput,
  surahs: SurahSummary[],
): QuranDetectionResult {
  return detectQuranReference({ title: input.transcription }, surahs);
}

export function mergeQuranDetections(
  metadataResult: QuranDetectionResult,
  audioResult: QuranDetectionResult | null,
): QuranDetectionResult {
  if (metadataResult.confidence >= 85) {
    return metadataResult;
  }

  if (!audioResult || !audioResult.detected) {
    return metadataResult;
  }

  if (!metadataResult.detected && audioResult.detected) {
    return audioResult;
  }

  const sameSurah = metadataResult.surahNumber === audioResult.surahNumber;
  const overlappingAyahRange =
    metadataResult.ayahFrom !== null &&
    metadataResult.ayahTo !== null &&
    audioResult.ayahFrom !== null &&
    audioResult.ayahTo !== null &&
    Math.max(metadataResult.ayahFrom, audioResult.ayahFrom) <=
      Math.min(metadataResult.ayahTo, audioResult.ayahTo);

  const oneHasNoAyahs =
    metadataResult.ayahFrom === null || audioResult.ayahFrom === null;

  const isAgreement = sameSurah && (overlappingAyahRange || oneHasNoAyahs);

  if (isAgreement) {
    return {
      ...(metadataResult.ayahFrom !== null ? metadataResult : audioResult),
      confidence: 96,
      needsReview: false,
    };
  }

  return {
    ...metadataResult,
    needsReview: true,
  };
}
