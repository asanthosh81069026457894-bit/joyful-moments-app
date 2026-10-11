import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MoraSphere } from "@/components/mora-sphere";
import { useMoraSession } from "@/lib/mora-session";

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
  const [boot, setBoot] = useState<"loading" | "identity" | "ready">("loading");
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const start = performance.now();
    const timer = setInterval(() => {
      const n = Math.min(100, Math.round((performance.now() - start) / 33));
      setProgress(n);
      if (n === 100) { clearInterval(timer); setBoot("identity"); }
    }, 33);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (boot !== "identity") return;
    const timer = setTimeout(() => setBoot("ready"), 1400);
    return () => clearTimeout(timer);
  }, [boot]);
  return <div className="jarvis-app"><div className="jarvis-shell">
    <header className="jarvis-header">Mora</header>
    <main className="mora-welcome"><div className="mora-welcome-orb"><MoraSphere /></div><h1>Mora</h1>
      <Button variant="outline" disabled={loading} asChild><Link to={user ? "/talk" : "/auth"}>{user ? "Continue to Mora" : "Sign in"}<ArrowRight /></Link></Button>
    </main><div className="home-indicator" aria-hidden="true" />
  </div>{boot !== "ready" && <div className="boot-screen" aria-label="Mora activation">
    {boot === "loading" ? <div className="boot-core"><span>{progress}</span><i className="boot-orbit" /><i className="boot-orbit second" /></div> : <div className="identity-stage"><MoraSphere /><p>Mora</p></div>}
  </div>}</div>;
}
