# Copilot Instructions

## Workflow
- **TDD always.** Before changing existing code, run its tests first to confirm the baseline. Write a failing test before implementing. Red → Green → Refactor.
- Never implement a feature or fix a bug without a corresponding test.
- Small, focused commits with descriptive messages.

## Architecture
- Next.js App Router. React Server Components by default — `"use client"` only when state or effects are required.
- Tailwind CSS v4 only — no CSS modules, no styled-components.
- All site content lives in `content/` as JSON. No database.
- `src/app/api/` routes are excluded from the static export at build time (CI deletes the directory before `next build`).
- Icons: **Lucide React** only. No inline SVGs, no other icon libraries. Size with Tailwind (`className="w-4 h-4"`).
- Admin panel is decomposed into focused modules: `src/app/admin/hooks/` (state/logic) and `src/app/admin/components/` (one tab per file). The orchestrator `page.tsx` only wires them together.
- Admin Save and Publish are separate actions — Save writes to disk, Publish commits and pushes.

## Code Style
- TypeScript strict mode. No `any` without a comment explaining why.
- `interface` over `type` for object shapes.
- Named exports for utilities and hooks; default exports for page and component files.

## Testing
- Jest 30 + ts-jest + React Testing Library. Test files at `__tests__/<mirrored-src-path>/<name>.test.ts(x)`.
- Mock all external dependencies (fs, fetch, child_process, git) — never hit real APIs or the filesystem in tests.
- Prefer `.toBe()` / `.toEqual()` over `.toBeTruthy()`.

## Code Quality
- All new code must pass `npm run lint:quality` with zero warnings (ESLint + sonarjs).
- Thresholds: cyclomatic complexity ≤ 15, cognitive complexity ≤ 15, nesting depth ≤ 4. No exemptions — refactor by extracting named helpers instead.
- Duplicate string literals in `.ts` files (≥ 4 occurrences) must be extracted to a named constant. `.tsx` files are exempt.

## README
- Major features (new route, new user-visible behaviour, architecture change, new dev script) require a README update before the work is done.
- The README hardcodes the test count in two places — keep both current whenever the count changes:
  - Development section: `npm test # <N> tests across <S> suites`
  - Testing section prose: `Jest + React Testing Library with <N> tests...`

## Design species
- The site's look comes from dated design species in `src/lib/genome/species.ts`, each with a homepage in `src/components/species/`. To add or retire one (e.g. the monthly species scout), follow `docs/species-scout.md`. Every species needs an `added` date (ISO, the day it is added); never edit an existing species' date.
- Generation info appears in a species homepage only as one short, text-only label that belongs to the style (Terminal's window title, Editorial's page number), marked `data-generation-label`; otherwise it stays in the footer. `__tests__/app/home.test.tsx` enforces this. See docs/species-scout.md.

## Daily design (Claude and Astra in turns)
- A day can have its own homepage in `src/daily/<date>/`, made in turns. Before touching that folder, read `docs/daily-design.md`, and check `handoff.json` for whose turn it is.
- On a design turn, change only files in that one folder. No Git, installs, network or other files if you are Astra; the sync on the PC sends your work.
- `npm run daily -- check <date>` must pass before you hand over, and handing over (`npm run daily -- hand …`) is the last thing you do.
- These pages may draw their artwork as inline SVG. Every other rule here still holds.
