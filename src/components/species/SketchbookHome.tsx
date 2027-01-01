/**
 * Sketchbook species — the homepage as a drawn page.
 *
 * The name is lettered by hand and stands on a shelf among the day's
 * things. Each skill has its own small study, set at uneven heights the
 * way drawings land on a page, and posts sit beside storyboard frames.
 * There are no boxes and no handwriting font: the drawing carries the
 * hand, and everything meant for reading is plain type.
 */
import Link from "next/link";
import { siteConfig } from "@/lib/siteConfig";
import { content } from "@/lib/content";
import { formatPostDate } from "@/lib/dates";
import { canLetter } from "@/lib/genome/sketch/letters";
import { studiesFor } from "@/lib/genome/sketch/studies";
import PostSigil from "@/components/PostSigil";
import { MarkerSwipe, SketchbookArt, SketchFrame, SketchRule, SketchStudy } from "@/components/art";
import { getCtas, type SpeciesHomeProps } from "./shared";

/** Where each study lands on the page, top to bottom. */
const DROPS = ["", "md:mt-20", "md:mt-8"];

export default function SketchbookHome({ genome, posts }: SpeciesHomeProps) {
  const { name, tagline } = siteConfig;
  const drawn = canLetter(name);
  const cards = content.home.featureCards;
  const studies = studiesFor(cards.map((card) => card.title));

  return (
    <div className="max-w-6xl mx-auto px-5 md:px-6 pt-6 md:pt-10 pb-12">
      <section>
        <p className="font-display text-xl md:text-2xl font-medium">{content.home.greeting}</p>
        <h1 className={drawn ? "sr-only" : "font-display text-[clamp(3rem,11vw,8rem)] font-bold tracking-tight leading-none"}>{name}</h1>
        <SketchbookArt seed={genome.seed} name={drawn ? name : ""} className="-mt-3 md:-mt-10" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 mt-2">
          <p className="font-display text-2xl md:text-4xl font-medium tracking-tight leading-tight max-w-xl">{tagline}</p>
          <nav className="flex flex-wrap items-center gap-x-8 gap-y-4 text-lg font-medium">
            {getCtas().map((cta) =>
              cta.primary ? (
                <Link key={cta.href} href={cta.href} className="relative isolate px-7 py-3 text-[var(--sketch-on-wash)] transition-transform hover:-rotate-2">
                  <MarkerSwipe seed={genome.seed} className="absolute inset-0 -z-10 w-full h-full" />
                  {cta.label}
                </Link>
              ) : (
                <Link key={cta.href} href={cta.href} className="group relative py-2 transition-colors hover:text-accent">
                  {cta.label}
                  <SketchRule seed={cta.href} className="absolute left-0 -bottom-0.5 w-full transition-transform group-hover:translate-y-0.5" />
                </Link>
              ),
            )}
          </nav>
        </div>
      </section>

      <section className="grid md:grid-cols-3 gap-x-14 gap-y-14 mt-20 md:mt-24">
        {cards.map((card, i) => (
          <article key={card.title} className={DROPS[i % DROPS.length]}>
            <SketchStudy id={studies[i]} seed={genome.seed} className="h-40 md:h-44" />
            <h2 className="font-display text-2xl font-bold tracking-tight mt-6">{card.title}</h2>
            <p className="mt-3 leading-relaxed text-muted">{card.description}</p>
          </article>
        ))}
      </section>

      {posts.length > 0 && (
        <section className="mt-24">
          <div className="flex items-end justify-between gap-6 mb-10">
            <div>
              <h2 className="font-display text-3xl md:text-4xl font-bold tracking-tight">Recent Posts</h2>
              <SketchRule seed={genome.seed} className="w-44 mt-1" />
            </div>
            <Link href="/blog" className="text-muted hover:text-accent transition-colors">
              View all &rarr;
            </Link>
          </div>
          <ul className="grid md:grid-cols-2 gap-x-14 gap-y-10">
            {posts.map((post) => (
              <li key={post.slug}>
                <Link href={`/blog/${post.slug}`} className="group flex gap-5 items-start">
                  <span className="relative shrink-0 w-32 md:w-40 transition-transform group-hover:-rotate-2">
                    <SketchFrame seed={post.slug} className="w-full" />
                    <PostSigil slug={post.slug} tags={post.tags} className="absolute inset-0 m-auto w-14 h-14 md:w-16 md:h-16" />
                  </span>
                  <span>
                    <span className="block font-display text-xl font-bold leading-snug group-hover:text-accent transition-colors">{post.title}</span>
                    <time className="block text-sm text-muted mt-1">{formatPostDate(post.date)}</time>
                    <span className="hidden md:block text-muted mt-2 line-clamp-2">{post.excerpt}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
