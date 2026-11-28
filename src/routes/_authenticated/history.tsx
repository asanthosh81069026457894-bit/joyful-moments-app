import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { ArrowLeft, ChevronDown, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getHistory } from "@/lib/mora.functions";
import { parseTranscript, type MoraTranscript } from "@/lib/mora-transcript";
import { readMoraGuestHistory } from "@/lib/mora-guest-history";
import { useMoraSession } from "@/lib/mora-session";

const historyOptions = queryOptions({ queryKey: ["mora-history"], queryFn: () => getHistory() });
const guestHistoryOptions = queryOptions({ queryKey: ["mora-guest-history"], queryFn: () => readMoraGuestHistory() });
export const Route = createFileRoute("/_authenticated/history")({
  head: () => ({ meta: [
    { title: "Conversation history — Mora" }, { name: "description", content: "Your private text transcripts from conversations with Mora." },
    { property: "og:title", content: "Conversation history — Mora" }, { property: "og:description", content: "Your private text transcripts from conversations with Mora." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }), component: History,
});

function History() {
  const { user } = useMoraSession();
  return user?.is_anonymous ? <GuestHistory /> : <AccountHistory />;
}

type HistoryConversation = { id: string; title: string; created_at: string; transcript: MoraTranscript[] };

function GuestHistory() {
  const { data } = useSuspenseQuery(guestHistoryOptions);
  return <HistoryPage conversations={data} />;
}

function AccountHistory() {
  const { data } = useSuspenseQuery(historyOptions);
  const conversations: HistoryConversation[] = data.map((conversation) => ({
    ...conversation,
    transcript: parseTranscript(conversation.transcript),
  }));
  return <HistoryPage conversations={conversations} />;
}

function HistoryPage({ conversations }: { conversations: HistoryConversation[] }) {
  return <div className="jarvis-app"><div className="jarvis-shell">
    <header className="jarvis-header mora-header"><Button variant="ghost" size="icon" asChild><Link to="/talk" aria-label="Back to Mora" title="Back to Mora"><ArrowLeft /></Link></Button><span>Mora</span></header>
    <main className="mora-history"><h1>Conversation history</h1>
      {conversations.length === 0 ? <div className="mora-empty"><MessageCircle /><p>No conversations yet</p><Button variant="outline" asChild><Link to="/talk">Talk to Mora</Link></Button></div> : conversations.map(conversation => <details key={conversation.id} className="mora-history-item">
        <summary><div><h2>{conversation.title}</h2><time dateTime={conversation.created_at}>{new Date(conversation.created_at).toLocaleString()}</time></div><ChevronDown /></summary>
        <div className="mora-transcript">{conversation.transcript.map((turn, i) => <div key={i}><h3>{turn.role === "user" ? "You" : "Mora"}</h3><p>{turn.text}</p></div>)}</div>
      </details>)}
    </main>
  </div></div>;
}