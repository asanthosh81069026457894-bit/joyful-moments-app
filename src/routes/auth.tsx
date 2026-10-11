import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MoraSphere } from "@/components/mora-sphere";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { useMoraSession } from "@/lib/mora-session";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [
    { title: "Sign in — Mora" }, { name: "description", content: "Sign in to your private Mora voice assistant." },
    { property: "og:title", content: "Sign in — Mora" }, { property: "og:description", content: "Sign in to your private Mora voice assistant." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }), component: Auth,
});

function Auth() {
  const { user } = useMoraSession();
  const navigate = useNavigate();
  const [signup, setSignup] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => { if (user) void navigate({ to: "/talk", replace: true }); }, [user, navigate]);
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const result = signup ? await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}/auth` } }) : await supabase.auth.signInWithPassword({ email, password });
      if (result.error) { setMessage(result.error.message); return; }
      if (result.data.session) await navigate({ to: "/talk", replace: true });
      else setMessage("Check your email to confirm your account, then sign in.");
    } catch { setMessage("Sign-in could not be completed. Please try again."); }
    finally { setBusy(false); }
  }
  async function google() {
    setBusy(true); setMessage("");
    try {
      const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: `${window.location.origin}/auth` });
      if (result.error) setMessage(result.error.message);
    } catch { setMessage("Google sign-in could not be completed. Please try again."); }
    finally { setBusy(false); }
  }
  return <div className="jarvis-app"><div className="jarvis-shell">
    <header className="jarvis-header">Mora</header>
    <main className="mora-auth">
      <div className="mora-auth-orb"><MoraSphere /></div>
      <h1>{signup ? "Create your account" : "Welcome to Mora"}</h1>
      <Button variant="outline" className="w-full" disabled={busy} onClick={google}>Continue with Google<ArrowRight /></Button>
      <div className="mora-divider">or</div>
      <form onSubmit={submit} className="mora-form">
        <label htmlFor="email">Email</label><input id="email" type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} required />
        <label htmlFor="password">Password</label><input id="password" type="password" autoComplete={signup ? "new-password" : "current-password"} minLength={6} value={password} onChange={e => setPassword(e.target.value)} required />
        <Button type="submit" disabled={busy}><Mail />{busy ? "Please wait…" : signup ? "Create account" : "Sign in"}</Button>
      </form>
      {message && <p role="status" className="mora-feedback">{message}</p>}
      <Button variant="link" disabled={busy} onClick={() => { setSignup(!signup); setMessage(""); }}>{signup ? "Already have an account? Sign in" : "Create an account"}</Button>
    </main><div className="home-indicator" aria-hidden="true" />
  </div></div>;
}