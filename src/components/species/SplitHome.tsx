/**
 * Split species — two panes.
 *
 * On wide screens a tinted panel holds the name, role and links in
 * place while the skills and writing scroll past beside it. The art
 * fills the foot of the panel. On phones the panes simply stack.
 */
import Link from "next/link";
import { siteConfig } from "@/lib/siteConfig";
import { content } from "@/lib/content";
import { formatPostDate } from "@/lib/dates";
import PostSigil from "@/components/PostSigil";
import { SplitArt } from "@/components/art";
import { featureIcons, getCtas, type SpeciesHomeProps } from "./shared";

export default function SplitHome({ genome, posts }: SpeciesHomeProps) {
  return (
    <div className="md:grid md:grid-cols-[minmax(20rem,5fr)_7fr]">
      <aside className="relative overflow-hidden bg-[color-mix(in_oklab,var(--color-accent)_14%,var(--color-background))] md:sticky md:top-16 md:h-[calc(100vh-4rem)] flex flex-col justify-between p-8 md:p-12 gap-10">
        <div className="relative">
          <p className="text-sm text-muted">{content.home.greeting}</p>
          <h1 className="font-display text-[clamp(3rem,6vw,5.5rem)] leading-[0.92] tracking-tight mt-3">
            {siteConfig.name}
          </h1>
          <p className="text-lg md:text-xl mt-6 max-w-sm leading-snug">{siteConfig.tagline}</p>
          <nav className="flex flex-wrap gap-3 mt-8">
            {getCtas().map((cta) => (
              <Link
                key={cta.href}
                href={cta.href}
                className={`rounded-lg px-5 py-2.5 font-medium transition-colors ${
                  cta.primary
                    ? "bg-accent text-on-accent hover:bg-accent-hover"
                    : "border border-foreground/40 hover:border-accent hover:text-accent"
                }`}
              >
                {cta.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="relative h-40 md:h-auto md:flex-1 md:max-h-72 -mx-8 md:-mx-12 -mb-8 md:-mb-12">
          <SplitArt seed={genome.seed} className="absolute inset-0" />
        </div>
      </aside>

      <div className="px-8 md:px-14 py-12 md:py-20 flex flex-col gap-16">
        <section className="flex flex-col gap-10">
          {content.home.featureCards.map((card) => (
            <article key={card.title} className="grid grid-cols-[2.5rem_1fr] gap-4">
              <span className="text-accent pt-1">{featureIcons[card.icon] ?? null}</span>
              <div>
                <h2 className="font-display text-2xl md:text-3xl leading-tight">{card.title}</h2>
                <p className="text-muted mt-2 leading-relaxed max-w-prose">{card.description}</p>
              </div>
            </article>
          ))}
        </section>

        {posts.length > 0 && (
          <section>
            <div className="flex items-baseline justify-between border-b border-border pb-3">
              <h2 className="font-display text-2xl">Recent Posts</h2>
              <Link href="/blog" className="text-sm text-muted hover:text-accent transition-colors">
                View all &rarr;
              </Link>
            </div>
            <ul>
              {posts.map((post) => (
                <li key={post.slug} className="border-b border-border">
                  <Link href={`/blog/${post.slug}`} className="group flex gap-5 py-6">
                    <PostSigil slug={post.slug} tags={post.tags} className="w-12 h-12 shrink-0" />
                    <span>
                      <time className="text-xs text-muted">{formatPostDate(post.date)}</time>
                      <span className="block font-display text-xl md:text-2xl mt-1 group-hover:text-accent transition-colors">
                        {post.title}
                      </span>
                      <span className="block text-muted mt-1 line-clamp-2">{post.excerpt}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
