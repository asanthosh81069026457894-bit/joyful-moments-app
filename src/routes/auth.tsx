import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MoraSphere } from "@/components/mora-sphere";
import { supabase } from "@/integrations/supabase/client";
import { useMoraSession } from "@/lib/mora-session";
import { readMoraTrial } from "@/lib/mora-trial";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [
    { title: "Sign in — Mora" }, { name: "description", content: "Sign in to Mora with your name and mobile number." },
    { property: "og:title", content: "Sign in — Mora" }, { property: "og:description", content: "Sign in to Mora with your name and mobile number." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }), component: Auth,
});

function Auth() {
  const { user } = useMoraSession();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    if (user && !user.is_anonymous) void navigate({ to: "/talk", replace: true });
    if (user?.is_anonymous) {
      const savedName = readMoraTrial()?.displayName;
      const metadataName = user.user_metadata["display_name"];
      setName(savedName ?? (typeof metadataName === "string" ? metadataName : ""));
    }
  }, [user, navigate]);
  const fullPhone = phone.trim().startsWith("+") ? phone.replace(/[^\d+]/g, "") : `+${phone.replace(/\D/g, "")}`;
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      if (!sent) {
        const { error } = await supabase.auth.signInWithOtp({ phone: fullPhone, options: { data: { display_name: name.trim() } } });
        if (error) { setMessage(error.message); return; }
        setSent(true); setMessage("We sent a code by SMS. Enter it below.");
      } else {
        const { data, error } = await supabase.auth.verifyOtp({ phone: fullPhone, token: code.trim(), type: "sms" });
        if (error) { setMessage(error.message); return; }
        if (data.session) await navigate({ to: "/talk", replace: true });
      }
    } catch { setMessage("Sign-in could not be completed. Please try again."); }
    finally { setBusy(false); }
  }
  return <div className="jarvis-app"><div className="jarvis-shell">
    <header className="jarvis-header">Mora</header>
    <main className="mora-auth">
      <div className="mora-auth-orb"><MoraSphere /></div>
      <h1>Continue with your mobile number</h1>
      <form onSubmit={submit} className="mora-form">
        <label htmlFor="name">Your name</label><input id="name" autoComplete="name" value={name} onChange={e => setName(e.target.value)} required disabled={sent} />
        <label htmlFor="phone">Mobile number (with country code)</label><input id="phone" type="tel" autoComplete="tel" placeholder="+91 98765 43210" value={phone} onChange={e => setPhone(e.target.value)} required disabled={sent} />
        {sent && <><label htmlFor="code">SMS code</label><input id="code" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={e => setCode(e.target.value)} required /></>}
        <Button type="submit" disabled={busy}><Phone />{busy ? "Please wait…" : sent ? "Verify code" : "Send SMS code"}</Button>
      </form>
      {message && <p role="status" className="mora-feedback">{message}</p>}
      {sent && <Button variant="link" disabled={busy} onClick={() => { setSent(false); setCode(""); setMessage(""); }}>Change number</Button>}
    </main><div className="home-indicator" aria-hidden="true" />
  </div></div>;
}
