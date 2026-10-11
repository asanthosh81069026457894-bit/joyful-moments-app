export type MoraTranscript = { role: "user" | "assistant"; text: string };

export function parseTranscript(value: unknown): MoraTranscript[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap(item => {
    if (!item || typeof item !== "object" || !("role" in item) || !("text" in item)) return [];
    if ((item.role !== "user" && item.role !== "assistant") || typeof item.text !== "string") return [];
    return [{ role: item.role, text: item.text }];
  });
}

export function conversationTitle(transcript: MoraTranscript[]) {
  return transcript.find(item => item.role === "user" && item.text.trim())?.text.trim().slice(0, 80) || "Mora conversation";
}