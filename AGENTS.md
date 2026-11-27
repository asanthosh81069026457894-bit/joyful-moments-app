<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Use the shared live voice hook and server relay for all spoken calls; this preserves connection lifetime, interruptions, correlation and immediate Stop cleanup.
- Render the sculptural assistant with a lazily imported Three.js scene; this keeps browser graphics outside SSR execution.
- Keep this reference recreation voice-only and session-scoped, without implying connected calendar, CRM or account operations.

- Keep phone-account voice and Cloud history under the authenticated layout; authorize every voice start and allow guest voice only through a server-checked seven-day anonymous session. This keeps free access time-limited at the service boundary.
- Persist signed-in text transcripts from the relay when a call finishes, including disconnects, and keep anonymous guest transcripts only on the device; never store recordings. This preserves each access mode's privacy boundary.
- Keep one root session listener and clear protected queries on sign-out; this prevents stale account data across sessions.
