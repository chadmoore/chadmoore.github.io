/**
 * The genome for this build of the site.
 *
 * Wraps buildGenome() with the real inputs: today's date, the blog's
 * posts, and optional overrides from the environment:
 *   GENOME_SEED — pin an exact look
 *   GENOME_DATE — build the generation for another day (e.g. preview tomorrow)
 *
 * A day with an approved design of its own (src/daily/, see
 * docs/daily-design.md) takes its name, type and palette from that
 * design. The day changes at midnight in New York, so a push to main in
 * the evening rebuilds today's look and never shows tomorrow's early.
 * Server-only (reads the blog from disk at build time).
 */
import { getAllPosts } from "@/lib/blog";
import { siteConfig } from "@/lib/siteConfig";
import { siteDay } from "@/lib/daily/design";
import { activeDaily } from "@/lib/daily/read";
import { buildGenome, type Genome } from "./genome";
import { hashString } from "./prng";

/** The day this build stands for, at noon UTC: GENOME_DATE, or today in the site's time zone. */
export function siteBuildDate(): Date {
  const override = process.env.GENOME_DATE;
  const parsed = override ? new Date(`${override}T12:00:00Z`) : null;
  return parsed && !Number.isNaN(parsed.getTime()) ? parsed : new Date(`${siteDay()}T12:00:00Z`);
}

/** The UTC day of a date, YYYY-MM-DD — the key a generation is archived under. */
export function dayOf(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function getSiteGenome(now: Date = siteBuildDate()): Genome {
  const posts = siteConfig.sections.blog ? getAllPosts() : [];
  const genome = buildGenome({
    date: now,
    posts: posts.map(({ slug, tags }) => ({ slug, tags })),
    seedOverride: process.env.GENOME_SEED || undefined,
  });
  return process.env.GENOME_SEED ? genome : withDaily(genome, dayOf(now));
}

/** Gives the genome the day's own design, if it has an approved one. */
function withDaily(genome: Genome, day: string): Genome {
  const daily = activeDaily(day);
  if (!daily) return genome;
  const { id, name, hue, accentHue, chroma, radiusRem, displayFont } = daily.design;
  // The design's own seed: its artwork is the one that was looked at and
  // approved, whenever it is built and whatever is posted that day.
  const seed = `daily|${id}`;
  return {
    ...genome,
    seed,
    id: hashString(seed).toString(16).padStart(8, "0").slice(0, 6),
    scheme: "auto",
    hue,
    accentHue,
    chroma,
    radiusRem,
    displayFont,
    daily: { id, name },
  };
}
