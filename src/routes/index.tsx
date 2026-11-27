import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MoraSphere } from "@/components/mora-sphere";
import { supabase } from "@/integrations/supabase/client";
import { useMoraSession } from "@/lib/mora-session";
import {
  isMoraFreeAccessActive,
  moraFreeDaysRemaining,
  readMoraTrial,
  saveMoraTrial,
  type MoraTrial,
} from "@/lib/mora-trial";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "Mora — A conversation in your language" },
    { name: "description", content: "Your personal multilingual voice assistant, with private conversation history." },
    { property: "og:title", content: "Mora — A conversation in your language" },
    { property: "og:description", content: "Your personal multilingual voice assistant, with private conversation history." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }), component: Index,
});

function Index() {
  const { user, loading } = useMoraSession();
  const navigate = useNavigate();
  const [boot, setBoot] = useState<"loading" | "identity" | "ready">("loading");
  const [progress, setProgress] = useState(0);
  const [name, setName] = useState("");
  const [trial, setTrial] = useState<MoraTrial | null>(null);
  const [trialReady, setTrialReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const start = performance.now();
    const timer = setInterval(() => {
      const next = Math.min(100, Math.round((performance.now() - start) / 33));
      setProgress(next);
      if (next === 100) { clearInterval(timer); setBoot("identity"); }
    }, 33);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (boot !== "identity") return;
    const timer = setTimeout(() => setBoot("ready"), 1400);
    return () => clearTimeout(timer);
  }, [boot]);

  useEffect(() => {
    if (loading) return;
    let saved = readMoraTrial();
    if (user?.is_anonymous && !saved) {
      const metadataName = user.user_metadata["display_name"];
      saved = {
        displayName: typeof metadataName === "string" && metadataName.trim() ? metadataName.trim() : "Friend",
        startedAt: user.created_at,
      };
      saveMoraTrial(saved);
    }
    setTrial(saved);
    if (saved) setName(saved.displayName);
    setTrialReady(true);
  }, [loading, user]);

  async function beginFreeAccess(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const currentTrial = trial ?? readMoraTrial();
    if (currentTrial && !isMoraFreeAccessActive(currentTrial.startedAt)) {
      await navigate({ to: "/auth" });
      return;
    }
    const displayName = (currentTrial?.displayName ?? name).trim();
    if (!displayName) { setMessage("Enter your name to begin."); return; }
    setBusy(true);
    setMessage("");
    try {
      const { data, error } = await supabase.auth.signInAnonymously({ options: { data: { display_name: displayName } } });
      if (error || !data.user) throw error ?? new Error("Free access could not be started.");
      const nextTrial = currentTrial ?? { displayName, startedAt: data.user.created_at };
      saveMoraTrial(nextTrial);
      setTrial(nextTrial);
      await navigate({ to: "/talk" });
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Free access could not be started. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const guest = user?.is_anonymous === true;
  const trialActive = Boolean(trial && isMoraFreeAccessActive(trial.startedAt));
  const daysLeft = trial ? moraFreeDaysRemaining(trial.startedAt) : 0;

  return <div className="jarvis-app"><div className="jarvis-shell">
    <header className="jarvis-header">Mora</header>
    <main className="mora-welcome">
      <div className="mora-welcome-orb"><MoraSphere /></div>
      <h1>Mora</h1>
      {!loading && trialReady && (guest && trialActive ? <>
        <p className="mora-feedback">{daysLeft} {daysLeft === 1 ? "day" : "days"} of free access remaining</p>
        <Button variant="outline" asChild><Link to="/talk">Continue to Mora<ArrowRight /></Link></Button>
      </> : guest || (trial && !trialActive) ? <>
        <p className="mora-feedback">Your seven-day free access has ended. Verify your mobile number to continue.</p>
        <Button variant="outline" asChild><Link to="/auth">Continue with mobile number<ArrowRight /></Link></Button>
      </> : user ? <Button variant="outline" asChild><Link to="/talk">Continue to Mora<ArrowRight /></Link></Button> : <form onSubmit={beginFreeAccess} className="mora-form mora-free-form">
        <label htmlFor="free-name">Your name</label>
        <input id="free-name" autoComplete="name" maxLength={80} value={name} onChange={(event) => setName(event.target.value)} required disabled={busy} />
        <Button type="submit" variant="outline" disabled={busy}>{busy ? "Starting…" : "Start 7-day free access"}<ArrowRight /></Button>
        {message && <p role="alert" className="mora-feedback">{message}</p>}
      </form>)}
    </main><div className="home-indicator" aria-hidden="true" />
  </div>{boot !== "ready" && <div className="boot-screen" aria-label="Mora activation">
    {boot === "loading" ? <div className="boot-core"><span>{progress}</span><i className="boot-orbit" /><i className="boot-orbit second" /></div> : <div className="identity-stage"><MoraSphere /><p>Mora</p></div>}
  </div>}</div>;
}