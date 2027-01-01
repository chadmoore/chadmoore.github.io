/**
 * Blueprint species — the homepage as a technical drawing.
 *
 * Gridded drafting paper (see globals.css), the name with a dimension
 * line measured under it, skills as labelled parts in boxes with corner
 * ticks, the art as the drawing's main view, and a title block in the
 * corner with the links.
 */
import Link from "next/link";
import { siteConfig } from "@/lib/siteConfig";
import { content } from "@/lib/content";
import { formatPostDate } from "@/lib/dates";
import PostSigil from "@/components/PostSigil";
import { BlueprintArt } from "@/components/art";
import { getCtas, type SpeciesHomeProps } from "./shared";

const part = (i: number) => `A${i + 1}`;

/** A box with small tick marks at its corners, like a drafted frame. */
function Drafted({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`relative border border-border ${className}`}>
      <span aria-hidden="true" className="absolute -top-px -left-px w-3 h-3 border-t-2 border-l-2 border-foreground" />
      <span aria-hidden="true" className="absolute -top-px -right-px w-3 h-3 border-t-2 border-r-2 border-foreground" />
      <span aria-hidden="true" className="absolute -bottom-px -left-px w-3 h-3 border-b-2 border-l-2 border-foreground" />
      <span aria-hidden="true" className="absolute -bottom-px -right-px w-3 h-3 border-b-2 border-r-2 border-foreground" />
      {children}
    </div>
  );
}

export default function BlueprintHome({ genome, posts }: SpeciesHomeProps) {
  return (
    <div className="max-w-6xl mx-auto px-6 py-12 md:py-16 flex flex-col gap-12">
      <section className="grid md:grid-cols-[1fr_20rem] gap-8">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted">{content.home.greeting}</p>
          <h1 className="font-display text-[clamp(2.75rem,8vw,6rem)] font-semibold tracking-tight leading-none mt-3 inline-block">
            {siteConfig.name}
          </h1>
          <div aria-hidden="true" className="flex items-center gap-2 mt-3 max-w-xl text-accent">
            <span className="h-3 border-l border-current" />
            <span className="flex-1 border-t border-current" />
            <span className="h-3 border-l border-current" />
          </div>
          <p className="text-xl md:text-2xl mt-8 max-w-xl leading-snug">{siteConfig.tagline}</p>
        </div>
        <Drafted className="self-end bg-background/70">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted border-b border-border px-4 py-2">
            Title block
          </p>
          <nav className="flex flex-col">
            {getCtas().map((cta) => (
              <Link
                key={cta.href}
                href={cta.href}
                className={`flex justify-between px-4 py-3 border-b border-border last:border-b-0 font-mono text-sm hover:text-accent transition-colors ${
                  cta.primary ? "text-accent" : ""
                }`}
              >
                {cta.label}
                <span aria-hidden="true">&rarr;</span>
              </Link>
            ))}
          </nav>
        </Drafted>
      </section>

      <Drafted className="relative h-56 md:h-72 overflow-hidden">
        <BlueprintArt seed={genome.seed} className="absolute inset-0" />
        <p className="absolute left-4 bottom-3 font-mono text-[10px] uppercase tracking-[0.2em] text-muted">Main view</p>
      </Drafted>

      <section className="grid md:grid-cols-3 gap-6">
        {content.home.featureCards.map((card, i) => (
          <Drafted key={card.title} className="p-6 bg-background/70">
            <p className="font-mono text-xs text-accent">PART {part(i)}</p>
            <h2 className="font-display font-semibold text-xl mt-3">{card.title}</h2>
            <p className="text-muted mt-2 leading-relaxed">{card.description}</p>
          </Drafted>
        ))}
      </section>

      {posts.length > 0 && (
        <section>
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="font-display font-semibold text-2xl">Recent Posts</h2>
            <Link href="/blog" className="font-mono text-xs text-muted hover:text-accent transition-colors">
              View all &rarr;
            </Link>
          </div>
          <Drafted className="bg-background/70">
            <ul>
              {posts.map((post) => (
                <li key={post.slug} className="border-b border-border last:border-b-0">
                  <Link href={`/blog/${post.slug}`} className="group flex items-center gap-4 px-5 py-4">
                    <PostSigil slug={post.slug} tags={post.tags} className="w-9 h-9 shrink-0" />
                    <span className="flex-1 font-medium group-hover:text-accent transition-colors">{post.title}</span>
                    <time className="font-mono text-xs text-muted">{formatPostDate(post.date)}</time>
                  </Link>
                </li>
              ))}
            </ul>
          </Drafted>
        </section>
      )}
    </div>
  );
}
