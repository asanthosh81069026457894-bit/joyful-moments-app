export const moraApps = [
  { id: "whatsapp", name: "WhatsApp", url: "https://wa.me/" },
  { id: "instagram", name: "Instagram", url: "https://instagram.com/" },
  { id: "youtube", name: "YouTube", url: "https://youtube.com/" },
  { id: "facebook", name: "Facebook", url: "https://facebook.com/" },
  { id: "gmail", name: "Gmail", url: "https://mail.google.com/" },
  { id: "maps", name: "Maps", url: "https://maps.google.com/" },
] as const;
export type MoraApp = (typeof moraApps)[number];

/** Finds an "open <app>" request in what the user said. */
export function findOpenCommand(text: string): MoraApp | null {
  const lower = text.toLowerCase();
  if (!/\b(open|launch|start|kholo|khol)\b/.test(lower)) return null;
  return moraApps.find(a => lower.includes(a.name.toLowerCase()) || lower.includes(a.id)) ?? null;
}

export function isMoraAppOpenAllowed(app: MoraApp | null, permissionGranted: boolean): app is MoraApp {
  return permissionGranted && app !== null;
}
