/**
 * Poster species — the homepage as a printed poster.
 *
 * A full-bleed generated artwork with the name set huge across its foot,
 * heavy rules, and posts as a big-type index. Light scheme, high chroma.
 */
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { siteConfig } from "@/lib/siteConfig";
import { content } from "@/lib/content";
import { formatPostDate } from "@/lib/dates";
import PostSigil from "@/components/PostSigil";
import { PosterArt } from "@/components/art";
import { getCtas, type SpeciesHomeProps } from "./shared";

export default function PosterHome({ genome, posts }: SpeciesHomeProps) {
  return (
    <div>
      <section className="relative isolate min-h-[78vh] flex flex-col justify-end overflow-hidden bg-accent/10 border-b-4 border-foreground">
        <PosterArt seed={genome.seed} className="absolute inset-0 -z-10" />
        <div className="max-w-6xl w-full mx-auto px-6 pb-10">
          <p className="font-mono text-sm mb-4">{content.home.greeting}</p>
          <h1 className="font-display text-[clamp(3.25rem,12vw,10.5rem)] leading-[0.84] max-w-[8ch]">
            {siteConfig.name}
          </h1>
          <div className="mt-8 flex flex-col md:flex-row md:items-end md:justify-between gap-6">
            <p className="text-xl md:text-2xl max-w-xl font-medium">{siteConfig.tagline}</p>
            <nav className="flex flex-wrap gap-3">
              {getCtas().map((cta) => (
                <Link
                  key={cta.href}
                  href={cta.href}
                  className={`inline-flex items-center gap-2 px-6 py-4 text-base font-bold rounded-lg border-2 border-foreground transition-colors ${
                    cta.primary
                      ? "bg-foreground text-background hover:bg-accent hover:border-accent hover:text-on-accent"
                      : "bg-background hover:bg-foreground hover:text-background"
                  }`}
                >
                  {cta.label}
                  <ArrowUpRight className="w-5 h-5" />
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-6">
        <section className="grid md:grid-cols-3 gap-8 py-16">
          {content.home.featureCards.map((card) => (
            <article key={card.title} className="border-t-4 border-foreground pt-5">
              <h2 className="font-display text-xl font-bold leading-tight">{card.title}</h2>
              <p className="text-muted mt-3">{card.description}</p>
            </article>
          ))}
        </section>

        {posts.length > 0 && (
          <section className="pb-20">
            <div className="flex items-baseline justify-between border-b-4 border-foreground pb-3">
              <h2 className="font-display text-3xl font-bold">Recent Posts</h2>
              <Link href="/blog" className="font-bold hover:text-accent transition-colors">
                View all &rarr;
              </Link>
            </div>
            {posts.map((post) => (
              <Link
                key={post.slug}
                href={`/blog/${post.slug}`}
                className="group grid grid-cols-[auto_1fr_auto] items-center gap-6 py-6 border-b-2 border-foreground/20"
              >
                <PostSigil slug={post.slug} tags={post.tags} className="w-12 h-12" />
                <span className="font-display text-2xl md:text-4xl font-bold leading-tight group-hover:text-accent transition-colors">
                  {post.title}
                </span>
                <time className="font-mono text-sm text-muted">{formatPostDate(post.date)}</time>
              </Link>
            ))}
          </section>
        )}
      </div>
    </div>
  );
}
