import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { isMoraFreeAccessActive } from "@/lib/mora-trial";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    if (data.user.is_anonymous && !isMoraFreeAccessActive(data.user.created_at)) {
      throw redirect({ to: "/auth" });
    }
    return { user: data.user };
  },
  component: Outlet,
});