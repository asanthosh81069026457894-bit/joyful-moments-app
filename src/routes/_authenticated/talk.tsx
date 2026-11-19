import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { findOpenCommand, moraApps, type MoraApp } from "@/lib/mora-apps";
import { AudioLines, History, LogOut, Mic, MicOff, Play, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MoraSphere } from "@/components/mora-sphere";
import { useLiveVoice, type LiveEvent } from "@/hooks/use-live-voice";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/talk")({
  head: () => ({ meta: [
    { title: "Talk to Mora — Your voice assistant" }, { name: "description", content: "Speak naturally with Mora in your language, with private text-only history." },
    { property: "og:title", content: "Talk to Mora — Your voice assistant" }, { property: "og:description", content: "Speak naturally with Mora in your language, with private text-only history." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }), component: Talk,
});

function Talk() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [consent, setConsent] = useState(false);
  const [dialog, setDialog] = useState(false);
  const [caption, setCaption] = useState("");
  const speaker = useRef("assistant");
  const [speaking, setSpeaking] = useState(false);
  const [seconds, setSeconds] = useState<number | null>(null);
  const [historyState, setHistoryState] = useState("");
  const [allowed, setAllowed] = useState<string[]>([]);
  const [pending, setPending] = useState<MoraApp | null>(null);
  const heard = useRef("");
  useEffect(() => { try { setAllowed(JSON.parse(localStorage.getItem("mora-apps") || "[]")); } catch { /* ignore */ } }, []);
  function toggleApp(id: string) { setAllowed(old => { const next = old.includes(id) ? old.filter(a => a !== id) : [...old, id]; localStorage.setItem("mora-apps", JSON.stringify(next)); return next; }); }
  function openApp(app: MoraApp) { setPending(null); window.open(app.url, "_blank", "noopener"); }
  const voice = useLiveVoice({
    getAccessToken: async () => {
      const { data, error } = await supabase.auth.getSession();
      if (error || !data.session) throw new Error("Sign in again to talk to Mora.");
      return data.session.access_token;
    },
    onEvent(event: LiveEvent) {
      if (event.type === "session.input_transcript.delta" || event.type === "session.output_transcript.delta") {
        const role = event.type.includes("input") ? "user" : "assistant";
        const delta = typeof event["delta"] === "string" ? event["delta"] : "";
        const same = speaker.current === role; speaker.current = role;
        setSpeaking(role === "assistant"); setCaption(old => same ? old + delta : delta);
        if (role === "user") {
          heard.current = same ? heard.current + delta : delta;
          const app = findOpenCommand(heard.current);
          if (app) { heard.current = ""; if (allowedRef.current.includes(app.id)) { setPending(app); window.open(app.url, "_blank", "noopener"); } else setHistoryState(`Allow ${app.name} below so Mora can open it.`); }
        }
      }
      if (event.type === "gateway.session.created") setSeconds(15);
      if (event.usage?.seconds !== undefined) setSeconds(Math.max(15, event.usage.seconds));
      if (event.type === "app.history.saved") { setHistoryState("Conversation saved"); void queryClient.invalidateQueries({ queryKey: ["mora-history"] }); }
      if (event.type === "app.history.error") setHistoryState(event.error?.message || "Conversation could not be saved.");
    },
  });
  const allowedRef = useRef(allowed); allowedRef.current = allowed;
  const canStart = voice.status === "idle" || voice.status === "closed";
  function begin() { setCaption(""); setSeconds(null); setHistoryState(""); speaker.current = "assistant"; voice.start(); }
  async function signOut() {
    voice.stop();
    await queryClient.cancelQueries(); queryClient.clear();
    await supabase.auth.signOut(); await navigate({ to: "/auth", replace: true });
  }
  return <div className="jarvis-app"><div className="jarvis-shell">
    <header className="jarvis-header mora-header"><span>Mora</span><Button variant="ghost" size="icon" aria-label="Sign out" title="Sign out" onClick={signOut}><LogOut /></Button></header>
    <main className="voice-view"><h1 className="voice-greeting">Hey <strong>Mora</strong> <span aria-hidden="true">👋</span></h1>
      <div className="voice-caption" aria-live="polite">{caption}</div>
      <div className="orb-stage"><MoraSphere active={voice.status === "connected"} speaking={speaking && voice.status === "connected"} /></div>
      <div className="voice-status" role="status">
        {voice.error ? <p className="voice-error" role="alert">{voice.error}</p> : voice.status === "connecting" ? "Connecting…" : voice.status === "stopping" ? "Ending conversation…" : voice.status === "connected" ? voice.muted ? "Microphone muted" : "Mora is here" : "Ready when you are"}
        {seconds !== null && <p>{seconds} billable voice seconds{voice.finalized === false ? " · final usage unconfirmed" : ""}</p>}
        {historyState && <p>{historyState}</p>}
        {pending && <Button variant="outline" onClick={() => openApp(pending)}>Open {pending.name}</Button>}
        <div className="mora-apps" aria-label="Apps Mora may open">{moraApps.map(a => <label key={a.id}><input type="checkbox" checked={allowed.includes(a.id)} onChange={() => toggleApp(a.id)} />{a.name}</label>)}</div>
        {voice.playbackBlocked && <Button variant="ghost" onClick={voice.resumePlayback}><Play />Play voice</Button>}
      </div>
    </main>
    <audio ref={voice.audioRef} className="voice-audio" autoPlay />
    <footer className="jarvis-footer">
      <Button variant="ghost" size="icon" className="jarvis-control" disabled={canStart} aria-label="End conversation" title="End conversation" onClick={voice.stop}><X /></Button>
      <Button variant="ghost" size="icon" className={canStart ? "jarvis-start" : "jarvis-control"} disabled={voice.status === "stopping"} aria-label={canStart ? "Talk to Mora" : voice.status === "connecting" ? "Cancel connection" : voice.muted ? "Unmute microphone" : "Mute microphone"} title={canStart ? "Talk to Mora" : "Microphone"} onClick={() => { if (canStart) { if (consent) begin(); else setDialog(true); } else if (voice.status === "connecting") voice.stop(); else voice.setMuted(!voice.muted); }}>{canStart ? <AudioLines /> : voice.status === "connecting" ? <X /> : voice.muted ? <MicOff /> : <Mic />}</Button>
      <Button variant="ghost" size="icon" className="jarvis-control" asChild><Link to="/history" aria-label="Conversation history" title="History" onClick={voice.stop}><History /></Link></Button>
    </footer><div className="home-indicator" aria-hidden="true" />
  </div>
  {dialog && <div className="dialog-veil"><section className="jarvis-dialog" role="dialog" aria-modal="true" aria-label="Talk to Mora">
    <Button className="dialog-close" variant="ghost" size="icon" aria-label="Close dialog" onClick={() => setDialog(false)}><X /></Button>
    <h2>Talk to Mora</h2><p>Mora needs microphone access. Your voice is processed during the call; only text transcripts are saved privately to your history, not recordings.</p>
    <p>Voice usage is billed, with a 15-second minimum per conversation.</p>
    <Button className="voice-consent" onClick={() => { setConsent(true); setDialog(false); begin(); }}><Mic />Start conversation</Button>
  </section></div>}
  </div>;
}