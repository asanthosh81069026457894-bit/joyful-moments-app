import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { conversationTitle, type MoraTranscript } from "./mora-transcript";
import { isMoraFreeAccessActive } from "./mora-trial";

export async function authorizeVoice(token: unknown) {
  if (typeof token !== "string" || !token.trim()) throw new Error("Sign in to talk to Mora.");
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Voice sign-in is unavailable. Please try again later.");
  const client = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user) throw new Error("Your sign-in expired. Sign in again to talk to Mora.");
  if (data.user.is_anonymous && !isMoraFreeAccessActive(data.user.created_at)) {
    throw new Error("Your seven-day free access has ended. Verify your mobile number to continue.");
  }
  const userId = data.user.id;
  return {
    async save(id: string, transcript: MoraTranscript[]) {
      if (data.user.is_anonymous || !transcript.length) return;
      const { error } = await client.from("voice_conversations").insert({
        id, user_id: userId, title: conversationTitle(transcript),
        transcript: transcript.map(({ role, text }) => ({ role, text })),
      });
      if (error) throw new Error("This conversation could not be saved to history.");
    },
  };
}