/**
 * Aurora species — the homepage as glass over light.
 *
 * A centred hero with gradient type and a glowing primary action, glass
 * cards for features and posts, all over the slow aurora backdrop that
 * globals.css paints behind the page.
 */
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { siteConfig } from "@/lib/siteConfig";
import { content } from "@/lib/content";
import { formatPostDate } from "@/lib/dates";
import { getSpecies } from "@/lib/genome/species";
import PostSigil from "@/components/PostSigil";
import { featureIcons, getCtas, HeroArt, type SpeciesHomeProps } from "./shared";

const glass = "rounded-xl border border-border bg-surface backdrop-blur-xl";

export default function AuroraHome({ genome, posts }: SpeciesHomeProps) {
  return (
    <div className="max-w-6xl mx-auto px-6">
      <section className="relative isolate py-24 md:py-36 text-center">
        <HeroArt
          genome={genome}
          className="absolute inset-0 -z-10 opacity-60 [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_70%)]"
        />
        <p className={`${glass} inline-flex items-center gap-2 px-4 py-1.5 text-sm text-muted rounded-full`}>
          <span className="w-2 h-2 rounded-full bg-accent shadow-[0_0_12px_var(--color-accent)]" />
          Generation {genome.generation} &middot; {getSpecies(genome.species).name}
        </p>
        <p className="font-mono text-sm text-accent mt-8">{content.home.greeting}</p>
        <h1 className="font-display text-[clamp(3rem,9vw,7.5rem)] font-semibold tracking-tight leading-[0.95] mt-3 bg-[linear-gradient(100deg,var(--color-foreground)_20%,var(--color-accent)_50%,var(--color-foreground)_80%)] bg-clip-text text-transparent">
          {siteConfig.name}
        </h1>
        <p className="text-lg md:text-2xl text-muted max-w-2xl mx-auto mt-6">{siteConfig.tagline}</p>
        <nav className="flex flex-wrap justify-center gap-3 mt-10">
          {getCtas().map((cta) => (
            <Link
              key={cta.href}
              href={cta.href}
              className={`group inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-medium transition-all ${
                cta.primary
                  ? "bg-accent text-on-accent shadow-[0_0_40px_-6px_var(--color-accent)] hover:shadow-[0_0_60px_-4px_var(--color-accent)]"
                  : `${glass} rounded-full hover:border-accent`
              }`}
            >
              {cta.label}
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          ))}
        </nav>
      </section>

      <section className="grid md:grid-cols-3 gap-4 pb-16">
        {content.home.featureCards.map((card) => (
          <article key={card.title} className={`${glass} p-6 flex flex-col gap-3`}>
            <span className="text-accent">{featureIcons[card.icon] ?? null}</span>
            <h2 className="font-display font-semibold text-lg">{card.title}</h2>
            <p className="text-sm text-muted">{card.description}</p>
          </article>
        ))}
      </section>

      {posts.length > 0 && (
        <section className={`${glass} p-6 md:p-8 mb-16`}>
          <div className="flex items-baseline justify-between mb-6">
            <h2 className="font-display font-semibold text-2xl">Recent Posts</h2>
            <Link href="/blog" className="text-sm text-muted hover:text-accent transition-colors">
              View all &rarr;
            </Link>
          </div>
          <div className="divide-y divide-border">
            {posts.map((post) => (
              <Link
                key={post.slug}
                href={`/blog/${post.slug}`}
                className="group flex items-center gap-5 py-4"
              >
                <PostSigil slug={post.slug} tags={post.tags} className="w-10 h-10" />
                <span className="flex-1 font-medium group-hover:text-accent transition-colors">{post.title}</span>
                <time className="text-sm text-muted font-mono shrink-0">{formatPostDate(post.date)}</time>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
