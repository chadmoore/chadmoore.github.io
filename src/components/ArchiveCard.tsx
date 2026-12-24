/**
 * ArchiveCard — one past generation in the design archive.
 *
 * Shows a live, scaled-down preview of that day's frozen homepage (a
 * lazy iframe, so only cards near the viewport load), its date,
 * generation and species, and two swatches of its colours. The whole
 * card links to the frozen page; the frame itself is inert, and loads the
 * page with ?still so its moving lines stay still in the grid.
 *
 * Archived pages are plain HTML files, not app routes, so this uses a
 * normal <a> rather than next/link.
 */
import { archiveHref, type ArchiveEntry } from "@/lib/genome/archive";
import { formatArchiveDay } from "@/lib/genome/freeze";

interface Props {
  entry: ArchiveEntry;
  /** True for the look the site is showing right now. */
  isToday?: boolean;
}

export default function ArchiveCard({ entry, isToday = false }: Props) {
  const href = archiveHref(entry.folder);
  const date = formatArchiveDay(entry.day);
  const swatches = [
    { label: "Base colour", background: `oklch(0.35 0.04 ${entry.hue})` },
    { label: "Accent colour", background: `oklch(0.66 ${entry.chroma} ${entry.accentHue})` },
  ];

  return (
    <article className="group relative overflow-hidden rounded-xl border border-border transition-colors hover:border-accent focus-within:border-accent">
      <div className="relative aspect-[16/10] overflow-hidden bg-surface-hover">
        <iframe
          src={`${href}?still`}
          title={`Preview of the ${date} design`}
          loading="lazy"
          tabIndex={-1}
          aria-hidden="true"
          className="absolute left-0 top-0 h-[400%] w-[400%] origin-top-left scale-25 pointer-events-none border-0"
        />
        {isToday && (
          <span className="absolute left-3 top-3 rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-on-accent">
            Today
          </span>
        )}
      </div>
      <div className="flex items-start justify-between gap-3 p-4">
        <div className="min-w-0">
          <h2 className="font-semibold">
            <a href={href} className="after:absolute after:inset-0 focus-visible:outline-none group-hover:text-accent">
              {date}
            </a>
          </h2>
          <p className="text-sm">{entry.speciesName}</p>
          <p className="font-mono text-xs text-muted">
            Generation {entry.generation} &middot; genome {entry.id}
            {entry.rebuilt && <> &middot; Rebuilt later</>}
          </p>
        </div>
        <div className="flex shrink-0 gap-1.5 pt-1">
          {swatches.map((s) => (
            <span
              key={s.label}
              data-swatch
              title={s.label}
              className="h-5 w-5 rounded-full border border-border"
              style={{ background: s.background }}
            />
          ))}
        </div>
      </div>
    </article>
  );
}
