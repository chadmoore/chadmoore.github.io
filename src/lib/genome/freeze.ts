/**
 * Freezes a built homepage into a self-contained archived page.
 *
 * The static export already inlines the CSS (next.config: inlineCss), so
 * a day's look is the HTML plus its fonts. Freezing:
 *   - strips every script (the page renders fully without JavaScript;
 *     when the archive is published, withDriftScript adds back one small
 *     script so the hero's live drift still moves)
 *   - points fonts at the archive's own copies, /archive/_media/…,
 *     because a later build may stop shipping them
 *   - marks the copy noindex and adds a small banner saying what it is
 *
 * Pure: the script in scripts/archive-design.ts does the file work.
 */
import { parseManifest, type ArchiveEntry } from "./archive";

export interface FrozenPage {
  html: string;
  /** Font file names the page needs copied into /archive/_media. */
  fonts: string[];
}

export const ARCHIVE_MEDIA_PATH = "/archive/_media";

/** The bundled drift animation archived pages load (see src/lib/genome/archiveDrift.ts). */
export const ARCHIVE_DRIFT_SCRIPT = `${ARCHIVE_MEDIA_PATH}/drift.js`;

const SCRIPT_TAG = /<script\b[^>]*>[\s\S]*?<\/script>/gi;
const SCRIPT_PRELOAD = /<link\b[^>]*\bas="script"[^>]*>/gi;
const MODULE_PRELOAD = /<link\b[^>]*\brel="modulepreload"[^>]*>/gi;
const FONT_URL = /\/_next\/static\/media\/([\w.-]+)/g;

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** "2026-12-23" → "Dec 23, 2026", fixed to UTC so the day never shifts. */
export function formatArchiveDay(day: string): string {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

const BANNER_STYLE = [
  "position:fixed",
  "left:12px",
  "bottom:12px",
  "z-index:2147483647",
  "max-width:calc(100vw - 24px)",
  "padding:8px 14px",
  "border-radius:999px",
  "background:rgba(10,10,10,.88)",
  "color:#f5f5f5",
  "font:500 12px/1.4 ui-sans-serif,system-ui,sans-serif",
  "box-shadow:0 4px 16px rgba(0,0,0,.25)",
].join(";");

const LINK_STYLE = "color:#fff;text-decoration:underline;margin-left:10px";

function banner(entry: ArchiveEntry): string {
  const parts = [
    "Archived design",
    formatArchiveDay(entry.day),
    `Generation ${entry.generation}`,
    entry.speciesName,
    `genome ${entry.id}`,
  ];
  const note = entry.rebuilt ? " (rebuilt later from that day&#39;s genome)" : "";
  return (
    `<div role="note" style="${BANNER_STYLE}">` +
    `${parts.map(escapeHtml).join(" &middot; ")}${note}` +
    `<a href="/archive" style="${LINK_STYLE}">All designs</a>` +
    `<a href="/" style="${LINK_STYLE}">Today&#39;s site</a>` +
    "</div>"
  );
}

export function freezePage(builtHtml: string, entry: ArchiveEntry): FrozenPage {
  const fonts = new Set<string>();
  const html = builtHtml
    .replace(SCRIPT_TAG, "")
    .replace(SCRIPT_PRELOAD, "")
    .replace(MODULE_PRELOAD, "")
    .replace(FONT_URL, (_match, file: string) => {
      fonts.add(file);
      return `${ARCHIVE_MEDIA_PATH}/${file}`;
    })
    .replace(/<head>/i, '<head><meta name="robots" content="noindex"/>')
    .replace(/<\/body>/i, `${banner(entry)}</body>`);
  return { html, fonts: [...fonts] };
}

/**
 * Adds the archive's drift script to a frozen page, once. Applied when the
 * archive is published rather than when it's frozen, so every deploy ships
 * the current motion to every archived day.
 */
export function withDriftScript(html: string): string {
  if (html.includes(ARCHIVE_DRIFT_SCRIPT)) return html;
  return html.replace(/<\/body>/i, `<script src="${ARCHIVE_DRIFT_SCRIPT}" defer></script></body>`);
}

/** <meta name> the layout stamps the genome under, for the archive script to read back. */
export const GENOME_META_NAME = "genome-archive";

/** The meta tag's content for an entry. */
export function genomeMetaContent(entry: ArchiveEntry): string {
  return JSON.stringify(entry);
}

const ENTITIES: Record<string, string> = {
  "&quot;": '"',
  "&#x27;": "'",
  "&#39;": "'",
  "&lt;": "<",
  "&gt;": ">",
  "&amp;": "&",
};

function decodeAttribute(value: string): string {
  return value.replace(/&(?:quot|#x27|#39|lt|gt|amp);/g, (entity) => ENTITIES[entity]);
}

/** Reads the genome entry a built page was stamped with, or null. */
export function readGenomeMeta(html: string): ArchiveEntry | null {
  const tag = new RegExp(`<meta name="${GENOME_META_NAME}" content="([^"]*)"`).exec(html);
  if (!tag) return null;
  const [entry] = parseManifest(`{"entries":[${decodeAttribute(tag[1])}]}`);
  return entry ?? null;
}
