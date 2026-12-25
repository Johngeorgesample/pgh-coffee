# CLAUDE.md

Next.js 15 map of Pittsburgh coffee shops. Checks: `npm run lint`, `npm run typecheck`, `npm run test:run`.

## Keeping local work cheap

- While iterating, run `npx vitest run --changed origin/main`. Run the full suite once before pushing.
- When filtering test output, keep the `FAIL` lines so a failure doesn't need a second run.
- Don't run full checks in several worktrees at once; the suites compete for the same cores and tests time out.
- Give new worktrees dependencies with `cp -Rc` or `npm ci`. Turbopack exits on a symlinked `node_modules`.
- Cap every wait on a dev server, and stop waiting if its process has exited.
- In Playwright, wait for a specific element with a 5–10s timeout. `networkidle` never settles because the map keeps fetching.
