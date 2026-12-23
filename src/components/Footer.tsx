/**
 * Footer — The bottom of the page, the end of the scroll.
 *
 * Minimal by design: copyright, a few links, nothing more.
 * Links and name come from content.json (single source of truth — DRY).
 * The year auto-updates via Date() so this never goes stale.
 *
 * If you're reading this in 2030 and the site still says the
 * right year, you're welcome.
 *
 * Also stamps the build's genome: which generation of the design
 * you're looking at, and a short fingerprint of its seed. The stamp
 * links to /archive, where every past generation is kept.
 */
import Link from "next/link";
import { content } from "@/lib/content";
import type { Genome } from "@/lib/genome/genome";
import { getSpecies } from "@/lib/genome/species";

interface Props {
  /** This build's genome; shown as a small "generation" stamp. */
  genome?: Genome;
}

export default function Footer({ genome }: Props) {
  return (
    <footer className="border-t border-border py-8 mt-16">
      {/* Centered container matching the site's max-width */}
      <div className="max-w-5xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-muted">
        <div className="flex flex-col items-center md:items-start gap-1">
          <p>&copy; {new Date().getFullYear()} {content.site.name}. All rights reserved.</p>
          {genome && (
            <p className="font-mono text-xs" title={`Seed: ${genome.seed}`}>
              <Link href="/archive" className="hover:text-accent transition-colors">
                Generation {genome.generation} &middot; {getSpecies(genome.species).name} &middot; genome {genome.id}
              </Link>
            </p>
          )}
        </div>
        <div className="flex gap-6">
          <a
            href={`mailto:${content.site.links.email}`}
            className="hover:text-accent transition-colors"
          >
            Email
          </a>
          <a
            href={content.site.links.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-accent transition-colors"
          >
            LinkedIn
          </a>
          <a
            href={content.site.links.github}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-accent transition-colors"
          >
            GitHub
          </a>
        </div>
      </div>
    </footer>
  );
}
