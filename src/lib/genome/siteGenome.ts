/**
 * The genome for this build of the site.
 *
 * Wraps buildGenome() with the real inputs: today's date, the blog's
 * posts, and an optional GENOME_SEED override from the environment.
 * Server-only (reads the blog from disk at build time).
 */
import { getAllPosts } from "@/lib/blog";
import { siteConfig } from "@/lib/siteConfig";
import { buildGenome, type Genome } from "./genome";

export function getSiteGenome(now: Date = new Date()): Genome {
  const posts = siteConfig.sections.blog ? getAllPosts() : [];
  return buildGenome({
    date: now,
    posts: posts.map(({ slug, tags }) => ({ slug, tags })),
    seedOverride: process.env.GENOME_SEED || undefined,
  });
}
