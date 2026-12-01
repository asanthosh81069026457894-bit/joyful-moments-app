import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { isMoraAppOpenAllowed, parseMoraCommand, type MoraAppAction } from "@/lib/mora-apps";
import { ArrowLeft, AudioLines, History, LogOut, Mic, MicOff, Play, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MoraSphere } from "@/components/mora-sphere";
import { useLiveVoice, type LiveEvent } from "@/hooks/use-live-voice";
import { supabase } from "@/integrations/supabase/client";
import { useMoraSession } from "@/lib/mora-session";
import { saveMoraGuestConversation } from "@/lib/mora-guest-history";
import type { MoraTranscript } from "@/lib/mora-transcript";

export const Route = createFileRoute("/_authenticated/talk")({
  head: () => ({ meta: [
    { title: "Talk to Mora — Your voice assistant" }, { name: "description", content: "Speak naturally with Mora in your language, with private text-only history." },
    { property: "og:title", content: "Talk to Mora — Your voice assistant" }, { property: "og:description", content: "Speak naturally with Mora in your language, with private text-only history." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }), component: Talk,
});

function Talk() {
  const { user } = useMoraSession();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [consent, setConsent] = useState(false);
  const [dialog, setDialog] = useState(false);
  const [caption, setCaption] = useState("");
  const speaker = useRef("assistant");
  const [speaking, setSpeaking] = useState(false);
  const [seconds, setSeconds] = useState<number | null>(null);
  const [historyState, setHistoryState] = useState("");
  const [appAccess, setAppAccess] = useState(false);
  const [pending, setPending] = useState<MoraAppAction | null>(null);
  const heard = useRef("");
  const commandTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const guestCall = useRef<{ id: string; createdAt: string } | null>(null);
  const guestTranscript = useRef<MoraTranscript[]>([]);
  useEffect(() => { setAppAccess(localStorage.getItem("mora-app-access") === "true"); }, []);
  useEffect(() => () => {
    if (commandTimer.current) clearTimeout(commandTimer.current);
  }, []);
  function toggleAppAccess() {
    setAppAccess((previous) => {
      const next = !previous;
      localStorage.setItem("mora-app-access", String(next));
      return next;
    });
  }
  function openApp(command: MoraAppAction) { setPending(null); window.open(command.href, "_blank", "noopener,noreferrer"); }
  function runVoiceCommand(text: string) {
    const command = parseMoraCommand(text);
    heard.current = "";
    if (!command) return;
    if (!isMoraAppOpenAllowed(command.app, appAccessRef.current)) {
      setHistoryState("Allow Mora to open supported apps and links before asking it to open one.");
      return;
    }
    setPending(command);
    const action = command.query ? `Search ${command.app.name} for “${command.query}”` : `Open ${command.app.name}`;
    setHistoryState(`${action} requested. If it did not open, use the button below.`);
    window.open(command.href, "_blank", "noopener,noreferrer");
  }
  function persistGuestTranscript() {
    const call = guestCall.current;
    if (user?.is_anonymous && call && guestTranscript.current.length) {
      saveMoraGuestConversation(call.id, call.createdAt, guestTranscript.current);
    }
  }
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
        if (user?.is_anonymous && delta) {
          const turns = guestTranscript.current;
          const last = turns[turns.length - 1];
          if (last?.role === role) turns[turns.length - 1] = { role, text: last.text + delta };
          else turns.push({ role, text: delta });
          persistGuestTranscript();
        }
        if (role === "user") {
          heard.current = same ? heard.current + delta : delta;
          if (commandTimer.current) clearTimeout(commandTimer.current);
          commandTimer.current = setTimeout(() => runVoiceCommand(heard.current), 900);
        }
      }
      if (event.type === "gateway.session.created") setSeconds(15);
      if (event.usage?.seconds !== undefined) setSeconds(Math.max(15, event.usage.seconds));
      if (event.type === "app.history.saved") {
        setHistoryState(user?.is_anonymous ? "Saved on this device" : "Conversation saved");
        if (!user?.is_anonymous) void queryClient.invalidateQueries({ queryKey: ["mora-history"] });
      }
      if (event.type === "app.history.error") setHistoryState(event.error?.message || "Conversation could not be saved.");
      if (event.type === "app.closed") persistGuestTranscript();
    },
  });
  const appAccessRef = useRef(appAccess); appAccessRef.current = appAccess;
  const canStart = voice.status === "idle" || voice.status === "closed";
  function begin() {
    setCaption(""); setSeconds(null); setHistoryState(""); speaker.current = "assistant";
    if (commandTimer.current) clearTimeout(commandTimer.current);
    heard.current = ""; setPending(null);
    guestTranscript.current = [];
    guestCall.current = user?.is_anonymous ? { id: crypto.randomUUID(), createdAt: new Date().toISOString() } : null;
    voice.start();
  }
  async function signOut() {
    voice.stop();
    if (user?.is_anonymous) { await navigate({ to: "/", replace: true }); return; }
    await queryClient.cancelQueries(); queryClient.clear();
    await supabase.auth.signOut(); await navigate({ to: "/auth", replace: true });
  }
  return <div className="jarvis-app"><div className="jarvis-shell">
    <header className="jarvis-header mora-header"><span>Mora</span><Button variant="ghost" size="icon" aria-label={user?.is_anonymous ? "Back to Mora" : "Sign out"} title={user?.is_anonymous ? "Back to Mora" : "Sign out"} onClick={signOut}>{user?.is_anonymous ? <ArrowLeft /> : <LogOut />}</Button></header>
    <main className="voice-view"><h1 className="voice-greeting">Hey <strong>Mora</strong> <span aria-hidden="true">👋</span></h1>
      <div className="voice-caption" aria-live="polite">{caption}</div>
      <div className="orb-stage"><MoraSphere active={voice.status === "connected"} speaking={speaking && voice.status === "connected"} /></div>
      <div className="voice-status" role="status">
        {voice.error ? <p className="voice-error" role="alert">{voice.error}</p> : voice.status === "connecting" ? "Connecting…" : voice.status === "stopping" ? "Ending conversation…" : voice.status === "connected" ? voice.muted ? "Microphone muted" : "Mora is here" : "Ready when you are"}
        {seconds !== null && <p>{seconds} billable voice seconds{voice.finalized === false ? " · final usage unconfirmed" : ""}</p>}
        {historyState && <p>{historyState}</p>}
        {pending && <Button variant="outline" onClick={() => openApp(pending)}>Open {pending.app.name}</Button>}
        <label className="mora-app-access"><input type="checkbox" checked={appAccess} onChange={toggleAppAccess} />Allow Mora to open supported apps and links</label>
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
    <p>Your seven-day free access covers voice conversations. A mobile number is needed to continue afterward.</p>
    <Button className="voice-consent" onClick={() => { setConsent(true); setDialog(false); begin(); }}><Mic />Start conversation</Button>
  </section></div>}
  </div>;
}