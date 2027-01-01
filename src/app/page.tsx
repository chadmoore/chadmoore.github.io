/**
 * Homepage — The front door, redesigned every generation.
 *
 * The build's genome (src/lib/genome) picks a design species, and the
 * species decides the whole composition of this page: an editorial
 * cover, a bento grid, a terminal session, glass over aurora light, or
 * a printed poster. Each one shows the same content:
 *
 *  - Name, greeting, tagline and calls to action (adapting to which
 *    sections are enabled in siteConfig)
 *  - The feature cards from content.json
 *  - The latest posts (only if the blog is enabled and has posts)
 *  - Generated art grown from the genome's seed, with a live drift trace
 *
 * Species compositions live in src/components/species/. A day with a
 * design of its own (src/daily/<date>/) shows that instead.
 */
import { getAllPosts } from "@/lib/blog";
import { siteConfig } from "@/lib/siteConfig";
import { getSiteGenome } from "@/lib/genome/siteGenome";
import { SPECIES_HOMES } from "@/components/species";
import DailyHome from "@/components/daily/DailyHome";

/** How many recent posts the homepage shows. */
const RECENT_POSTS = 3;

export default function Home() {
  // Only fetch posts if the blog is enabled — no wasted I/O
  const recentPosts = siteConfig.sections.blog ? getAllPosts().slice(0, RECENT_POSTS) : [];
  const genome = getSiteGenome();
  if (genome.daily) return <DailyHome id={genome.daily.id} genome={genome} posts={recentPosts} />;

  const SpeciesHome = SPECIES_HOMES[genome.species];

  return <SpeciesHome genome={genome} posts={recentPosts} />;
}
