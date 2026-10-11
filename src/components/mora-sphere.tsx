import { ClientOnly } from "@tanstack/react-router";
import { lazy, Suspense } from "react";

const Orb = lazy(() => import("@/components/jarvis-orb"));
export function MoraSphere({ active = false, speaking = false }: { active?: boolean; speaking?: boolean }) {
  return <ClientOnly><Suspense fallback={null}><Orb active={active} speaking={speaking} /></Suspense></ClientOnly>;
}