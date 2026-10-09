import { createFileRoute, ClientOnly } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { CalendarDays, Circle, ChartNoAxesCombined, Settings2, FileText, LayoutGrid, Menu, X, Mic, MicOff, Play, AudioLines, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLiveVoice, type LiveEvent } from "@/hooks/use-live-voice";

const Orb = lazy(() => import("@/components/jarvis-orb"));
export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "Jarvis — A conversation in your language" },
    { name: "description", content: "Meet Jarvis, your multilingual voice assistant with a fluid animated presence." },
    { property: "og:title", content: "Jarvis — A conversation in your language" },
    { property: "og:description", content: "Meet Jarvis, your multilingual voice assistant with a fluid animated presence." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Index,
});

const items = [
  { name: "Calendar", icon: CalendarDays },
  { name: "Action Center", icon: Circle },
  { name: "CRM", icon: ChartNoAxesCombined },
  { name: "Account settings", icon: Settings2 },
  { name: "Reports", icon: FileText },
  { name: "Dashboard", icon: LayoutGrid },
];

function Sphere({ active = false, speaking = false }: { active?: boolean; speaking?: boolean }) {
  return <ClientOnly><Suspense fallback={null}><Orb active={active} speaking={speaking} /></Suspense></ClientOnly>;
}

function Index() {
  const [boot, setBoot] = useState<"loading" | "identity" | "ready">("loading");
  const [progress, setProgress] = useState(0);
  const [view, setView] = useState<"menu" | "voice">("menu");
  const [dialog, setDialog] = useState<string | null>(null);
  const [consented, setConsented] = useState(false);
  const [caption, setCaption] = useState("");
  const [speaker, setSpeaker] = useState("assistant");
  const currentSpeaker = useRef("assistant");
  const [seconds, setSeconds] = useState<number | null>(null);
  const [greetingError, setGreetingError] = useState("");
  const voice = useLiveVoice({ onEvent(event: LiveEvent) {
    if (event.type === "session.input_transcript.delta" || event.type === "session.output_transcript.delta") {
      const role = event.type.includes("input") ? "user" : "assistant";
      const text = typeof event["delta"] === "string" ? event["delta"] : "";
      const sameSpeaker = currentSpeaker.current === role;
      currentSpeaker.current = role;
      setSpeaker(role);
      setCaption(old => sameSpeaker ? old + text : text);
    }
    if (event.type === "gateway.session.created") setSeconds(15);
    if (event.usage?.seconds !== undefined) setSeconds(Math.max(15, event.usage.seconds));
    if (event.type === "app.greeting.error") setGreetingError(event.error?.message ?? "Opening voice could not be confirmed.");
  } });
  useEffect(() => {
    if (boot !== "loading") return;
    const start = performance.now();
    const timer = setInterval(() => {
      const n = Math.min(100, Math.round((performance.now() - start) / 33));
      setProgress(n);
      if (n === 100) { clearInterval(timer); setBoot("identity"); }
    }, 33);
    return () => clearInterval(timer);
  }, [boot]);
  useEffect(() => {
    if (boot !== "identity") return;
    const timer = setTimeout(() => setBoot("ready"), 1400);
    return () => clearTimeout(timer);
  }, [boot]);
  useEffect(() => {
    if (!dialog) return;
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") setDialog(null); };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [dialog]);
  const canStart = voice.status === "idle" || voice.status === "closed";
  function startVoice() {
    setView("voice");
    if (!consented) { setDialog("Talk to Jarvis"); return; }
    setCaption(""); setGreetingError(""); setSeconds(null); voice.start();
  }
  return <div className="jarvis-app">
    <div className="jarvis-shell">
      <header className="jarvis-header">{view === "menu" ? "Jarvis" : ""}</header>
      {view === "menu" ? <main className="jarvis-main">
        <h1>How can I assist you?</h1>
        <nav className="jarvis-menu" aria-label="Jarvis menu">
          {items.map(({ name, icon: Icon }) => <Button key={name} variant="ghost" className="jarvis-menu-item" onClick={() => setDialog(name)}><Icon />{name}</Button>)}
        </nav>
      </main> : <main className="voice-view">
        <p className="voice-greeting">Hey <strong>Jarvis</strong> <span aria-hidden="true">👋</span></p>
        <div className="voice-caption" aria-live="polite">{caption}</div>
        <div className="orb-stage"><Sphere active={voice.status === "connected"} speaking={speaker === "assistant" && voice.status === "connected"} /></div>
        <div className="voice-status" role="status">
          {voice.error ? <p className="voice-error" role="alert">{voice.error}</p> : greetingError ? <p role="alert">{greetingError}</p> : voice.status === "connecting" ? "Connecting…" : voice.status === "stopping" ? "Ending conversation…" : voice.status === "connected" ? voice.muted ? "Microphone muted" : speaker === "user" ? "Listening…" : "Jarvis is here" : "Ready when you are"}
          {seconds !== null && <p>{seconds} billable voice seconds{voice.finalized === false ? " · final usage unconfirmed" : ""}</p>}
          {voice.playbackBlocked && <Button variant="ghost" onClick={voice.resumePlayback}><Play />Play voice</Button>}
        </div>
      </main>}
      <audio ref={voice.audioRef} className="voice-audio" autoPlay />
      <footer className="jarvis-footer">
        <Button variant="ghost" size="icon" className="jarvis-control" aria-label={view === "voice" ? "End conversation" : "Replay activation"} title={view === "voice" ? "End conversation" : "Replay activation"} onClick={() => { if (view === "voice") { voice.stop(); setView("menu"); } else { setProgress(0); setBoot("loading"); } }}>{view === "voice" ? <X /> : <RotateCcw />}</Button>
        <Button variant="ghost" size="icon" className={canStart ? "jarvis-start" : "jarvis-control"} disabled={voice.status === "stopping"} aria-label={canStart ? "Talk to Jarvis" : voice.status === "connecting" ? "Cancel connection" : voice.muted ? "Unmute microphone" : "Mute microphone"} title={canStart ? "Talk to Jarvis" : "Microphone"} onClick={() => { if (canStart) startVoice(); else if (voice.status === "connecting") voice.stop(); else voice.setMuted(!voice.muted); }}>{canStart ? <AudioLines /> : voice.status === "connecting" ? <X /> : voice.muted ? <MicOff /> : <Mic />}</Button>
        <Button variant="ghost" size="icon" className="jarvis-control" aria-label="Open menu" title="Menu" onClick={() => setView(old => old === "voice" ? "menu" : "voice")}><Menu /></Button>
      </footer>
      <div className="home-indicator" aria-hidden="true" />
    </div>
    {boot !== "ready" && <div className="boot-screen" aria-label="Jarvis activation">
      {boot === "loading" ? <div className="boot-core"><span>{progress}</span><i className="boot-orbit" /><i className="boot-orbit second" /></div> : <div className="identity-stage"><Sphere /><p>Jarvis</p></div>}
    </div>}
    {dialog && <div className="dialog-veil" onClick={() => setDialog(null)}><section className="jarvis-dialog" role="dialog" aria-modal="true" aria-label={dialog} onClick={event => event.stopPropagation()}>
      <Button className="dialog-close" variant="ghost" size="icon" aria-label="Close dialog" onClick={() => setDialog(null)}><X /></Button>
      <h2>{dialog}</h2>
      {dialog === "Talk to Jarvis" ? <><p>Jarvis needs microphone access to hear you. Your voice is processed by the voice service during this conversation.</p><p>Speak in your preferred language. Voice usage is billed, with a 15-second minimum per conversation.</p><Button className="voice-consent" onClick={() => { setConsented(true); setDialog(null); setCaption(""); voice.start(); }}><Mic />Start conversation</Button></> : <><p>{dialog === "Account settings" ? "Jarvis follows the language you speak. Conversations stay within the current call." : `${dialog} is not connected. Jarvis cannot access or change your ${dialog.toLowerCase()} data.`}</p><Button className="voice-consent" variant="outline" onClick={() => { setDialog(null); startVoice(); }}><AudioLines />Talk to Jarvis</Button></>}
    </section></div>}
  </div>;
}
