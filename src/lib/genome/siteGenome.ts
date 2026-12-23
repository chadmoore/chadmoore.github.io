/**
 * The genome for this build of the site.
 *
 * Wraps buildGenome() with the real inputs: today's date, the blog's
 * posts, and optional overrides from the environment:
 *   GENOME_SEED — pin an exact look
 *   GENOME_DATE — build the generation for another day (e.g. preview tomorrow)
 * Server-only (reads the blog from disk at build time).
 */
import { getAllPosts } from "@/lib/blog";
import { siteConfig } from "@/lib/siteConfig";
import { buildGenome, type Genome } from "./genome";

/** The moment this build stands for: GENOME_DATE (at noon UTC) or now. */
export function siteBuildDate(): Date {
  const override = process.env.GENOME_DATE;
  const parsed = override ? new Date(`${override}T12:00:00Z`) : null;
  return parsed && !Number.isNaN(parsed.getTime()) ? parsed : new Date();
}

/** The UTC day of a date, YYYY-MM-DD — the key a generation is archived under. */
export function dayOf(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function getSiteGenome(now: Date = siteBuildDate()): Genome {
  const posts = siteConfig.sections.blog ? getAllPosts() : [];
  return buildGenome({
    date: now,
    posts: posts.map(({ slug, tags }) => ({ slug, tags })),
    seedOverride: process.env.GENOME_SEED || undefined,
  });
}
