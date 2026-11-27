import { conversationTitle, parseTranscript, type MoraTranscript } from "@/lib/mora-transcript";

export type MoraGuestConversation = {
  id: string;
  title: string;
  transcript: MoraTranscript[];
  created_at: string;
};

const GUEST_HISTORY_KEY = "mora-guest-history";

export function readMoraGuestHistory(): MoraGuestConversation[] {
  if (typeof window === "undefined") return [];
  try {
    const stored = window.localStorage.getItem(GUEST_HISTORY_KEY);
    if (!stored) return [];
    const value: unknown = JSON.parse(stored);
    if (!Array.isArray(value)) return [];
    return value.flatMap((item): MoraGuestConversation[] => {
      if (!item || typeof item !== "object") return [];
      if (!("id" in item) || typeof item.id !== "string") return [];
      if (!("title" in item) || typeof item.title !== "string") return [];
      if (!("created_at" in item) || typeof item.created_at !== "string") return [];
      const transcript = parseTranscript("transcript" in item ? item.transcript : null);
      if (!transcript.length) return [];
      return [{ id: item.id, title: item.title, transcript, created_at: item.created_at }];
    });
  } catch {
    return [];
  }
}

export function saveMoraGuestConversation(id: string, createdAt: string, transcript: MoraTranscript[]) {
  if (typeof window === "undefined" || !transcript.length) return;
  const conversation: MoraGuestConversation = {
    id,
    title: conversationTitle(transcript),
    transcript: transcript.map(({ role, text }) => ({ role, text })),
    created_at: createdAt,
  };
  const history = readMoraGuestHistory().filter((item) => item.id !== id);
  try {
    window.localStorage.setItem(GUEST_HISTORY_KEY, JSON.stringify([conversation, ...history].slice(0, 100)));
  } catch {
    // Keep voice sessions usable when device storage is unavailable or full.
  }
}