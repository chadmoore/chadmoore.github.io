/**
 * Bento species — the homepage as a grid of tiles.
 *
 * Name and generated art share the big tile; calls to action, features,
 * posts and a swatch of today's genome each get a tile of their own.
 */
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { siteConfig } from "@/lib/siteConfig";
import { content } from "@/lib/content";
import { formatPostDate } from "@/lib/dates";
import { getSpecies } from "@/lib/genome/species";
import PostSigil from "@/components/PostSigil";
import { featureIcons, getCtas, HeroArt, type SpeciesHomeProps } from "./shared";

const tile = "rounded-xl border border-border bg-surface/70 backdrop-blur-md p-6";
const SWATCHES = ["bg-accent", "bg-foreground", "bg-muted", "bg-surface-hover", "bg-background"];

export default function BentoHome({ genome, posts }: SpeciesHomeProps) {
  return (
    <div className="max-w-6xl mx-auto px-4 md:px-6 py-8 md:py-12">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 auto-rows-[minmax(8.5rem,auto)]">
        <section className={`${tile} relative col-span-2 row-span-2 overflow-hidden flex flex-col justify-between min-h-[22rem]`}>
          <HeroArt genome={genome} className="absolute inset-0 opacity-90" />
          <p className="relative font-mono text-sm text-accent">{content.home.greeting}</p>
          <div className="relative">
            <h1 className="font-display text-5xl md:text-7xl font-semibold tracking-tight leading-[0.95]">
              {siteConfig.name}
            </h1>
            <p className="text-lg md:text-xl text-muted mt-4 max-w-md">{siteConfig.tagline}</p>
          </div>
        </section>

        <div className={`${tile} p-0 overflow-hidden row-span-2 col-span-1 relative min-h-[16rem]`}>
          {/* eslint-disable-next-line @next/next/no-img-element -- static export, unoptimized images */}
          <img src="/avatar.png" alt="Portrait" className="absolute inset-0 w-full h-full object-cover" />
        </div>

        <nav className="row-span-2 col-span-1 grid gap-3 md:gap-4">
          {getCtas().map((cta) => (
            <Link
              key={cta.href}
              href={cta.href}
              className={`group rounded-xl p-5 flex flex-col justify-between font-medium transition-transform hover:-translate-y-0.5 ${
                cta.primary ? "bg-accent text-on-accent" : `${tile} hover:border-accent`
              }`}
            >
              <ArrowUpRight className="w-5 h-5 self-end transition-transform group-hover:rotate-45" />
              {cta.label}
            </Link>
          ))}
        </nav>

        {content.home.featureCards.map((card) => (
          <article key={card.title} className={`${tile} flex flex-col gap-3`}>
            <span className="w-10 h-10 rounded-lg bg-accent/12 text-accent grid place-items-center">
              {featureIcons[card.icon] ?? null}
            </span>
            <h2 className="font-display font-semibold text-lg leading-snug">{card.title}</h2>
            <p className="text-sm text-muted">{card.description}</p>
          </article>
        ))}

        <aside className={`${tile} flex flex-col justify-between`}>
          <p className="text-sm text-muted">
            Generation {genome.generation} &middot; {getSpecies(genome.species).name}
          </p>
          <div className="flex -space-x-2 mt-4">
            {SWATCHES.map((cls) => (
              <span key={cls} className={`w-9 h-9 rounded-full border-2 border-surface ${cls}`} />
            ))}
          </div>
          <p className="font-mono text-xs text-muted mt-4">genome {genome.id}</p>
        </aside>

        {posts.length > 0 && (
          <section className={`${tile} col-span-2 md:col-span-4`}>
            <div className="flex items-baseline justify-between mb-4">
              <h2 className="font-display font-semibold text-xl">Recent Posts</h2>
              <Link href="/blog" className="text-sm text-muted hover:text-accent transition-colors">
                View all &rarr;
              </Link>
            </div>
            <div className="grid md:grid-cols-3 gap-3">
              {posts.map((post) => (
                <Link
                  key={post.slug}
                  href={`/blog/${post.slug}`}
                  className="group rounded-lg border border-border bg-background/60 p-4 flex gap-4 hover:border-accent transition-colors"
                >
                  <PostSigil slug={post.slug} tags={post.tags} className="w-10 h-10" />
                  <span className="flex flex-col">
                    <span className="font-medium group-hover:text-accent transition-colors">{post.title}</span>
                    <time className="text-xs text-muted font-mono mt-1">{formatPostDate(post.date)}</time>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
