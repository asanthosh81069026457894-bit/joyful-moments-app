export const moraApps = [
  { id: "whatsapp", name: "WhatsApp", url: "https://wa.me/" },
  { id: "instagram", name: "Instagram", url: "https://instagram.com/" },
  { id: "youtube", name: "YouTube", url: "https://youtube.com/" },
  { id: "facebook", name: "Facebook", url: "https://facebook.com/" },
  { id: "gmail", name: "Gmail", url: "https://mail.google.com/" },
  { id: "maps", name: "Maps", url: "https://maps.google.com/" },
] as const;

export type MoraApp = (typeof moraApps)[number];
export type MoraAppAction = { app: MoraApp; href: string; query?: string };

type MoraAppId = MoraApp["id"];

const appAliases: Record<MoraAppId, string[]> = {
  whatsapp: ["whatsapp", "whats app", "व्हाट्सएप", "واتساب", "হোয়াটসঅ্যাপ"],
  instagram: ["instagram", "इंस्टाग्राम", "انستغرام", "ইনস্টাগ্রাম"],
  youtube: ["youtube", "you tube", "यूट्यूब", "يوتيوب", "ইউটিউব"],
  facebook: ["facebook", "फेसबुक", "فيسبوك", "ফেসবুক"],
  gmail: ["gmail", "जीमेल", "جيميل", "জিমেইল"],
  maps: ["google maps", "maps", "map", "गूगल मैप्स", "मैप्स", "خرائط جوجل", "ম্যাপ"],
};

const commandPhrases = [
  "open", "launch", "start", "go to", "switch to", "show me", "play", "listen to", "watch",
  "search", "find", "look up", "navigate to", "directions to", "take me to",
  "kholo", "khol", "chalao", "bajao", "dhundo", "खोलो", "खोलिए", "चालू करो", "चलाओ", "बजाओ", "ढूंढो", "खोजो",
  "abre", "abrir", "busca", "buscar", "reproduce", "pon", "escucha", "mira",
  "ouvre", "ouvrir", "cherche", "chercher", "joue", "lance",
  "افتح", "شغل", "تشغيل", "ابحث عن", "خذني إلى", "اذهب إلى",
  "খুলো", "খুলুন", "চালাও", "বাজাও", "খুঁজে", "খুঁজুন",
];

const searchPhrases = [
  "play", "listen to", "watch", "search", "find", "look up", "navigate to", "directions to", "take me to",
  "chalao", "bajao", "dhundo", "चलाओ", "बजाओ", "ढूंढो", "खोजो",
  "busca", "buscar", "reproduce", "pon", "escucha", "mira", "cherche", "chercher", "joue",
  "شغل", "تشغيل", "ابحث عن", "চালাও", "বাজাও", "খুঁজে", "খুঁজুন",
];

const fillerPhrases = [
  "please", "for", "for me", "on", "in", "to", "at", "and", "the", "a", "me", "my", "en", "para", "sur", "dans",
  "par", "pe", "ke liye", "में", "पर", "کے لیے", "على", "في", "من", "এ", "তে", "এর", "জন্য",
];

function normalizeText(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/gu, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/gu, " ")
    .trim();
}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
}

function hasPhrase(text: string, phrase: string) {
  const normalizedPhrase = normalizeText(phrase);
  if (!normalizedPhrase) return false;
  return new RegExp(`(?:^|\\s)${escapeRegex(normalizedPhrase)}(?=\\s|$)`, "u").test(text);
}

function removePhrase(text: string, phrase: string) {
  return text.replace(new RegExp(`(?:^|\\s)${escapeRegex(phrase)}(?=\\s|$)`, "gu"), " ");
}

function extractQuery(text: string, appId: MoraAppId) {
  let query = normalizeText(text);
  const removable = [...Object.values(appAliases).flat(), ...commandPhrases, ...fillerPhrases]
    .map(normalizeText)
    .filter(Boolean)
    .sort((left, right) => right.length - left.length);

  for (const phrase of removable) {
    query = removePhrase(query, phrase);
  }
  if (appId === "maps") query = removePhrase(query, "google");
  return query.replace(/\s+/gu, " ").trim().slice(0, 160);
}

/** Recognizes app launches and browser searches from common multilingual voice phrasing. */
export function parseMoraCommand(text: string): MoraAppAction | null {
  const normalized = normalizeText(text);
  const app = moraApps.find((candidate) => appAliases[candidate.id].some((alias) => normalized.includes(normalizeText(alias))));
  if (!app || !commandPhrases.some((phrase) => hasPhrase(normalized, phrase))) return null;

  const isSearch = searchPhrases.some((phrase) => hasPhrase(normalized, phrase));
  const query = isSearch ? extractQuery(text, app.id) : "";
  let href: string = app.url;
  if (query && app.id === "youtube") href = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
  if (query && app.id === "maps") href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

  return { app, href, ...(query ? { query } : {}) };
}

export function isMoraAppOpenAllowed(app: MoraApp | null, permissionGranted: boolean): app is MoraApp {
  return permissionGranted && app !== null;
}