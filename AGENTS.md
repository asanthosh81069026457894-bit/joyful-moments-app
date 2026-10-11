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

- Keep signed-in voice and history under the authenticated layout and authenticate every voice start before contacting the voice service; this separates UI gating from the server security boundary.
- Persist text transcripts from the relay when a call finishes, including disconnects; this avoids losing history when the voice screen unmounts and never stores recordings.
- Keep one root session listener and clear protected queries on sign-out; this prevents stale account data across sessions.
