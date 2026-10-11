import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getHistory = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.from("voice_conversations")
      .select("id, title, transcript, created_at").eq("user_id", context.userId).order("created_at", { ascending: false });
    if (error) throw new Error("Your conversation history could not be loaded. Please try again.");
    return data;
  });