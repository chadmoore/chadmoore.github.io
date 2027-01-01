/**
 * The kit for daily designs — everything a day's Home.tsx may import
 * from the site (besides lucide-react icons and its own files).
 *
 * It hands over the content (name, tagline, links, skills, posts) and the
 * seeded random generator, and deliberately holds no layout, artwork or
 * styling, so that no two days start from the same picture.
 */
import Link from "next/link";
import { content } from "@/lib/content";
import { siteConfig } from "@/lib/siteConfig";

export { Link };
export { createRng, type Rng } from "@/lib/genome/prng";
export { formatPostDate } from "@/lib/dates";
export { default as PostSigil } from "@/components/PostSigil";
export { getCtas, type Cta, type SpeciesHomeProps as DailyHomeProps } from "@/components/species/shared";

/** The words every homepage carries. Show them all, exactly as written. */
export const words = {
  greeting: content.home.greeting,
  name: siteConfig.name,
  tagline: siteConfig.tagline,
  skills: content.home.featureCards,
};
