# chadmoore.info

Personal homepage built with Next.js, React, and Tailwind CSS. Deployed to GitHub Pages as a fully static site — no server, no database, no CMS needed.

**Live:** [https://chadmoore.info](https://chadmoore.info)

## Pages

- **Home** — Hero intro with recent blog posts
- **About** — Bio, interactive skills grid, and contact info
- **Blog** — Markdown-based blog (posts in `content/blog/`)
- **CV** — Resume powered by `content/content.json` with AI-tagged skill highlights
- **Projects** — GitHub repos via API (currently soft-launched behind a feature flag)
- **Design archive** (`/archive`) — every daily generation of the site's design, kept as it looked on the day

## How It Works

### Dual-Mode Build

The same codebase runs two ways depending on environment:

- **Development** (`npm run dev`): Full Next.js app with API routes, an admin panel at `/admin`, and live filesystem access for editing content.
- **Production** (`npm run build`): Pure static export. The CI pipeline *physically deletes* `src/app/api/` before building, so admin routes don't just get disabled — they cease to exist in the artifact.

This is controlled by a single env var in `next.config.ts`:

```ts
output: process.env.STATIC_EXPORT === "1" ? "export" : undefined
```

### Generative, Evolving Design

The site's look is grown, not picked. Three layers, all in `src/lib/genome/`:

- **Design species** (`species.ts`, `components/species/`): each generation is born into a whole-site style — Editorial, Bento, Terminal, Aurora, Poster, Swiss, Neo-brutal, Index, Split, Blueprint or Sketchbook — with its own homepage composition, type families, page backdrop and generated artwork (`components/art/`): Terminal's changing glyphs, Blueprint's self-drawing part, Swiss's turning shapes, Editorial's halftone plate, Bento's Truchet tiles, Poster's cut-paper shapes, Neo-brutal's hopping stickers, Index's live plot, Split's contour map, Sketchbook's shelf of drawn letters and things (`src/lib/genome/sketch/`), and Aurora's flow lines. Each artwork is seeded by the day's genome and moves in CSS (so frozen archive pages keep it), and none of them moves under reduced motion. Every species follows the visitor's light or dark setting, with a designed look for each (`light-dark()` tokens in `globals.css`).
- **Rotation** (`rotation.ts`): from 2027-01-02 days are dealt in rounds. Each round shows every living species once in a seeded order, a species never returns within a bit over half a round (across round boundaries too), and a species new to the rotation goes first in its first round. A round's pool is fixed by what was living on its first day, so adding or retiring a species (by its `retired` date) never changes a day already shown. Days before the rotation keep the older weighted pick, so they rebuild exactly. Species retire a year after they were added.
- **Build-time genome** (`genome.ts`, `siteGenome.ts`): every build seeds a PRNG from the day (New York time, so an evening push never shows tomorrow early) plus the newest post's slug, picks the species, then mutates hue, accent, chroma, radius and display face within the species' ranges. These land as CSS custom properties and `data-species` / `data-scheme` attributes on `<html>`; `globals.css` derives the OKLCH palette and the species' shell styling from them. The deploy workflow also runs daily, so each day is a new generation (shown in the footer). Set `GENOME_SEED` to pin a look, or `GENOME_DATE=YYYY-MM-DD` to build another day's generation.
- **Post-driven art** (`topics.ts`, `art.ts`): each post gets a sigil grown from its slug and coloured by topic (AI → cyan, sci-fi → violet, gaming → magenta). Recent topics, weighted toward the newest, pull the site's hue toward their colour, so a run of posts on one beat visibly tints everything.
- **Live drift** (`drift.ts`, `components/DriftLayer.tsx`): in the browser, `--drift` shifts the hue through the visitor's local day, and in styles that declare `motion: "lines"` (Aurora today) a few long, soft lines drift slowly over the hero art, each fading in and out (it pauses offscreen and in hidden tabs). Every other style stays still apart from its own small touches, like Terminal's caret. Reduced-motion visitors get the colour drift only.

The hero art and sigils are server-rendered SVG, so the only client JavaScript added is the small drift layer.

### A Design of Its Own Each Day

A day can have a homepage designed just for it, made in turns by two AIs: Claude draws the first pass, ChatGPT's Astra is its art director on a PC and compares it with the last two weeks, and Claude checks it and puts it live. See [docs/daily-design.md](docs/daily-design.md).

- A design lives in `src/daily/<date>/` on its own branch, `design/<date>`. The site uses it only on its day and only once approved (`src/lib/daily/`); any other day runs a species from the rotation.
- `npm run daily` holds the commands both sides use. Its `check` limits a design to markup, drawing and scoped styles, and compares it in words with recent ones.
- The **Daily preview** workflow builds each `design/**` branch, photographs it on desktop and phone in light and dark, and sets it beside every look of the last two weeks. The pictures go to the `design-previews` branch.
- The **Daily publish** workflow moves a design to `main` once Claude has approved it and every check holds for that exact commit. `scripts/daily-due.mjs` says which of Claude's steps is due.
- `scripts/daily-sync.mjs` does the Git work on the PC, so that Astra only ever edits files.

### Design Archive

Each generation only lives for a day, and species retire after a year, so an old look is best kept as it was rather than recomputed later. Instead every deploy keeps one:

- The layout stamps each page with its genome (`<meta name="genome-archive">`).
- After the build, `scripts/archive-design.ts` freezes `out/index.html` into a self-contained page (`src/lib/genome/freeze.ts`): scripts stripped, fonts copied to `/archive/_media/`, `noindex`, and a small banner naming the day, generation and species.
- Frozen pages, fonts and `manifest.json` (the genome of every day, `src/lib/genome/archive.ts`) are committed to the orphan **`design-archive`** branch, which the deploy workflow checks out into `.design-archive/`, and copied into `out/archive/` so they ship with the site at `/archive/<YYYY-MM-DD>`.
- On the way into `out/archive/`, each archived day gets one script back, `/archive/_media/drift.js` (`src/lib/genome/archiveDrift.ts`, bundled with esbuild at deploy time), so archived days of line-drawing styles keep their moving lines with today's tuning (still styles stay still). The stored copies stay script-free, and the `/archive` thumbnails load each day with `?still` so the grid doesn't move.
- `/archive` (`src/app/archive/page.tsx`) lists them newest first with a live preview, swatches and today's look on top. The footer's generation stamp links there.
- If the look changes during a day (a new post re-seeds the genome), both are kept; the later one is `/archive/<day>-<genome id>`.

To backfill a missed day, rebuild it and archive it as rebuilt (an exact copy as long as the posts haven't changed since):

```bash
GENOME_DATE=2026-12-21 STATIC_EXPORT=1 npx next build
npx tsx scripts/archive-design.ts --archive .design-archive --rebuilt
```

### Feature Flags

`src/lib/siteConfig.ts` toggles entire sections on/off. This cascades through the whole site — nav links, homepage CTAs, and even data-loading are all gated. Disabled pages still exist and are routable; they're just unlinked.

```ts
sections: {
  about: true,
  projects: false,
  blog: true,
  cv: true,
}
```

### Filterable CV Experience

The CV page's work history is interactive. Filter toggles at the top of the Experience section control which highlight bullets are visible by cross-referencing each bullet's skill tags against the skills dictionary (where every skill carries proficiency, preference, and status). A bullet with no skill tags is always shown. A role whose every bullet is filtered out dims rather than disappears — the job title and company stay visible so the timeline stays readable. A **relevance** sort mode surfaces entries by skill density — the average quality-weight of skills per highlight bullet — so roles where every point demonstrates high-value skills float above roles that simply have more bullets. **date** (default) preserves the original reverse-chronological order.

### Three-Dimensional Skill System

Every skill is tagged on three orthogonal axes:

| Axis | Values | Purpose |
| ------ | -------- | --------- |
| **Proficiency** | expert, proficient, familiar | How well I know it |
| **Preference** | preferred, neutral | How much I want to use it |
| **Status** | active, legacy | Whether I'm currently using it |

These power an interactive `SkillsGrid` component with faceted filtering (toggle pills to hide dimensions) and multi-key weighted sorting. Expert+preferred+active floats to the top; familiar+neutral+legacy sinks to the bottom.

### Content as Flat Files

All content lives in `content/` — `content.json` for structured site and resume data and `.md` files with YAML frontmatter for blog posts. Both are read at build time with `fs.readFileSync`. No database, no headless CMS, no API calls during the build (except GitHub for the projects page, which fetches client-side to avoid rate limits in CI).

### Local-Only Admin Panel

The `/admin` page is a tabbed editor for site settings, homepage, about page, CV, skills, and blog posts that talks to local API routes which read/write files on disk. It features:

- **Dirty tracking** — Save buttons are disabled until you actually change something. Content data and blog posts are each compared against a JSON snapshot taken on load.
- **Save/Publish separation** — Save writes to disk (local only). Publish stages, commits, and pushes to git (triggering the deploy pipeline). The Publish button stays disabled until you've saved real changes.
- **Deep linking** — `DevEditLink` components on blog pages link to `/admin?tab=blog&edit={slug}`, auto-opening the editor for that post. These links are tree-shaken out of production builds.

### AI Skill Tagging

`scripts/tag-skills.ts` is an offline pipeline that reads `content.json`, sends each job's bullet points + the full skill vocabulary to OpenAI (`gpt-4o-mini`), and writes back enriched highlights like `{ text: "Built OAuth integration", skills: ["OAuth 2.0", "REST APIs"] }`. It's idempotent — re-running re-tags from scratch.

### Hand-Rolled Markdown

The blog renderer (`src/components/Markdown.tsx`) is ~40 lines of sequential regex replacements instead of a heavyweight markdown library. Handles fenced code blocks, headers, bold, italic, links, lists, and horizontal rules. Acceptable tradeoff for a single-author blog with no user-generated content.

## Blog Posts

Add a `.md` file to `content/blog/` with frontmatter:

```markdown
---
title: "Post Title"
date: "2026-02-23"
excerpt: "Short description."
tags: ["tag1", "tag2"]
---

Content here...
```

## Development

```bash
npm install
npm run dev       # http://localhost:3000 (with admin panel + API routes)
npm test          # 770 tests across 58 suites (and 6 per daily design)
npm run build     # static export to ./out
npm run lint:quality  # ESLint code-smell check (0 warnings allowed)
```

## Deployment

Pushes to `main` auto-deploy via GitHub Actions to GitHub Pages. A daily scheduled run rebuilds the site so the design's genome rolls over each day, and every deploy files that day's look in the design archive (pushed to the `design-archive` branch, so the build job needs `contents: write`).

A monthly **species scout** keeps the design current: a Claude Duet scheduled task follows [`docs/species-scout.md`](docs/species-scout.md) to research current web design, add one new design species (and maybe retire a dated one), and open a pull request for review. It never merges on its own. The workflow deletes `src/app/api/` before building, then exports static HTML. See `.github/workflows/deploy.yml`.

## Testing

Jest + React Testing Library with 770 tests across 58 suites mirroring the `src/` structure. Mocking strategy: `fs` and `gray-matter` mocked in content tests, `child_process` mocked for git publish tests, `next/link`, `next/navigation`, and `@/lib/siteConfig` mocked in component tests. `siteConfig` is mocked via `jest.requireActual` so component behavior tests stay isolated from admin-panel content changes.

| Suite | Description |
| --- | --- |
| `app/` | Page-level smoke tests (9 suites) |
| `components/` | species homepages (via `app/home`), `ArchiveCard`, `DevEditLink`, `DriftLayer`, `Footer`, `GenerativeHero`, `Header`, `Markdown`, `PostSigil`, `ProjectsList`, `SkillsGrid`, `TogglePill` |
| `content/` | CV JSON data shape |
| `lib/` | `admin`, `blog`, `dates`, `linkedin`, `siteConfig`, `skills`, `daily/*` (daily designs: format, reading, guard, uniqueness, report), `genome/*` (PRNG, species, rotation, genome, topics, art, drift, archive, freeze, archive manifest) |
| `scripts/` | PDF generation from CV data, design archive step, daily design commands and PC sync |
| `daily/` | The content contract, run on every design in `src/daily/` |

## Code Quality

`npm run lint:quality` runs ESLint with [eslint-plugin-sonarjs](https://github.com/SonarSource/SonarJS) and enforces the following thresholds (zero warnings allowed):

| Rule | Threshold |
| --- | --- |
| Cyclomatic complexity | ≤ 15 |
| Cognitive complexity | ≤ 15 |
| Nesting depth | ≤ 4 |
| Duplicate strings (`.ts` only) | < 4 occurrences |
| Identical functions, duplicated branches | error |

There are no exemptions — the admin panel is decomposed into focused hook and component modules (`src/app/admin/hooks/`, `src/app/admin/components/`), so no file requires a complexity override.

## Tech Stack

- [Next.js](https://nextjs.org) (App Router, conditional static export)
- [React](https://react.dev) 19 with React Compiler
- [Tailwind CSS](https://tailwindcss.com) v4 (custom dark theme via `@theme inline` tokens)
- [TypeScript](https://www.typescriptlang.org)
- [Lucide React](https://lucide.dev) for icons (maintained Feather Icons fork)
- [gray-matter](https://github.com/jonschlinkert/gray-matter) for blog frontmatter
- [Jest](https://jestjs.io) + [React Testing Library](https://testing-library.com/docs/react-testing-library/intro)
