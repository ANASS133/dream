export const DEFAULT_RECITER_ID = "mishary-alafasy";

export type ReciterConfig = {
  id: string;
  displayName: string;
  provider: "alquran-cloud";
  sourceIdentifier: string;
  baseUrl: string;
  localFolder?: string;
};

export const RECITERS = [
  {
    id: DEFAULT_RECITER_ID,
    displayName: "Mishary Rashid Alafasy",
    provider: "alquran-cloud",
    sourceIdentifier: "ar.alafasy",
    baseUrl: "https://cdn.islamic.network/quran/audio/128",
  },
  {
    id: "abdul-basit",
    displayName: "Abdul Basit Abdus Samad",
    provider: "alquran-cloud",
    sourceIdentifier: "ar.abdulsamad",
    baseUrl: "https://cdn.islamic.network/quran/audio/64",
  },
  {
    id: "abdurrahman-sudais",
    displayName: "Abdurrahman As-Sudais",
    provider: "alquran-cloud",
    sourceIdentifier: "ar.abdurrahmaansudais",
    baseUrl: "https://cdn.islamic.network/quran/audio/192",
  },
  {
    id: "maher-muaiqly",
    displayName: "Maher Al-Muaiqly",
    provider: "alquran-cloud",
    sourceIdentifier: "ar.mahermuaiqly",
    baseUrl: "https://cdn.islamic.network/quran/audio/128",
  },
  {
    id: "mahmoud-husary",
    displayName: "Mahmoud Khalil Al-Husary",
    provider: "alquran-cloud",
    sourceIdentifier: "ar.husary",
    baseUrl: "https://cdn.islamic.network/quran/audio/128",
  },
  {
    id: "abdullah-basfar",
    displayName: "Abdullah Basfar",
    provider: "alquran-cloud",
    sourceIdentifier: "ar.abdullahbasfar",
    baseUrl: "https://cdn.islamic.network/quran/audio/192",
  },
  {
    id: "abu-bakr-shaatree",
    displayName: "Abu Bakr Ash-Shaatree",
    provider: "alquran-cloud",
    sourceIdentifier: "ar.shaatree",
    baseUrl: "https://cdn.alislam.ru/quran/audio/128",
  },
  {
    id: "ahmed-al-ajmy",
    displayName: "Ahmed ibn Ali Al-Ajmy",
    provider: "alquran-cloud",
    sourceIdentifier: "ar.ahmedajamy",
    baseUrl: "https://cdn.islamic.network/quran/audio/128",
  },
  {
    id: "hani-rifai",
    displayName: "Hani Ar-Rifai",
    provider: "alquran-cloud",
    sourceIdentifier: "ar.hanirifai",
    baseUrl: "https://cdn.islamic.network/quran/audio/192",
  },
  {
    id: "mahmoud-husary-mujawwad",
    displayName: "Mahmoud Khalil Al-Husary (Mujawwad)",
    provider: "alquran-cloud",
    sourceIdentifier: "ar.husarymujawwad",
    baseUrl: "https://cdn.alislam.ru/quran/audio/128",
  },
  {
    id: "ali-hudhaify",
    displayName: "Ali ibn Abdurrahman Al-Hudhaify",
    provider: "alquran-cloud",
    sourceIdentifier: "ar.hudhaify",
    baseUrl: "https://cdn.islamic.network/quran/audio/128",
  },
  {
    id: "ibrahim-akhdar",
    displayName: "Ibrahim Al-Akhdar",
    provider: "alquran-cloud",
    sourceIdentifier: "ar.ibrahimakhbar",
    baseUrl: "https://cdn.islamic.network/quran/audio/32",
  },
  {
    id: "muhammad-ayyoub",
    displayName: "Muhammad Ayyoub",
    provider: "alquran-cloud",
    sourceIdentifier: "ar.muhammadayyoub",
    baseUrl: "https://cdn.islamic.network/quran/audio/128",
  },
  {
    id: "muhammad-jibreel",
    displayName: "Muhammad Jibreel",
    provider: "alquran-cloud",
    sourceIdentifier: "ar.muhammadjibreel",
    baseUrl: "https://cdn.islamic.network/quran/audio/128",
  },
  {
    id: "saud-al-shuraym",
    displayName: "Saud ibn Ibrahim Al-Shuraym",
    provider: "alquran-cloud",
    sourceIdentifier: "ar.saoodshuraym",
    baseUrl: "https://cdn.islamic.network/quran/audio/64",
  },
  {
    id: "shahriar-parhizgar",
    displayName: "Shahriar Parhizgar",
    provider: "alquran-cloud",
    sourceIdentifier: "ar.parhizgar",
    baseUrl: "https://cdn.islamic.network/quran/audio/48",
  },
  {
    id: "ayman-suwaid",
    displayName: "Ayman Suwaid",
    provider: "alquran-cloud",
    sourceIdentifier: "ar.aymanswoaid",
    baseUrl: "https://cdn.islamic.network/quran/audio/64",
  },
] as const satisfies readonly ReciterConfig[];

export type ReciterId = (typeof RECITERS)[number]["id"];

export function isReciterId(value: string): value is ReciterId {
  return RECITERS.some((reciter) => reciter.id === value);
}

export function getReciter(reciterId?: string | null): ReciterConfig {
  const resolvedId = reciterId || DEFAULT_RECITER_ID;
  const reciter = RECITERS.find((item) => item.id === resolvedId);

  if (!reciter) {
    throw new Error(`Unknown reciter: ${resolvedId}`);
  }

  return reciter;
}

export function getReciterAudioUrl(
  reciterId: string | null | undefined,
  globalAyahNumber: number,
) {
  if (!Number.isInteger(globalAyahNumber) || globalAyahNumber < 1) {
    throw new Error(`Invalid global Ayah number: ${globalAyahNumber}`);
  }

  const reciter = getReciter(reciterId);
  return `${reciter.baseUrl}/${reciter.sourceIdentifier}/${globalAyahNumber}.mp3`;
}
