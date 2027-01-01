/**
 * Terminal species — the homepage as a shell session.
 *
 * A window with a prompt, a blinking caret, links as bracketed buttons
 * with hard offset shadows, and posts as a log. The generated art sits
 * in a side pane like a running visualiser.
 */
import Link from "next/link";
import { siteConfig } from "@/lib/siteConfig";
import { content } from "@/lib/content";
import { getSpecies } from "@/lib/genome/species";
import PostSigil from "@/components/PostSigil";
import { TerminalArt } from "@/components/art";
import { getCtas, type SpeciesHomeProps } from "./shared";

function Prompt({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-sm text-muted mt-8 first:mt-0">
      <span className="text-accent">$</span> {children}
    </p>
  );
}

export default function TerminalHome({ genome, posts }: SpeciesHomeProps) {
  return (
    <div className="max-w-6xl mx-auto px-4 md:px-6 py-10 md:py-16">
      <div className="border-2 border-border bg-surface/90 shadow-[8px_8px_0_0_var(--color-accent)]">
        <div className="flex items-center gap-2 border-b-2 border-border px-4 py-2 text-xs text-muted">
          <span className="w-3 h-3 bg-accent" />
          <span className="w-3 h-3 border border-border" />
          <span className="w-3 h-3 border border-border" />
          <span className="ml-3" data-generation-label>
            gen-{genome.generation} &middot; {getSpecies(genome.species).name.toLowerCase()} &middot; {genome.id}
          </span>
        </div>

        <div className="grid md:grid-cols-[1fr_18rem]">
          <div className="p-6 md:p-10 min-w-0">
            <Prompt>whoami</Prompt>
            <p className="text-sm text-accent mt-3">{content.home.greeting}</p>
            <h1 className="text-[clamp(2.5rem,8vw,5.5rem)] font-bold tracking-tight leading-none mt-1 break-words">
              {siteConfig.name}
              <span aria-hidden="true" className="caret" />
            </h1>
            <p className="text-lg text-muted mt-4">
              <span aria-hidden="true">{"// "}</span>
              <span>{siteConfig.tagline}</span>
            </p>

            <Prompt>ls ./links</Prompt>
            <nav className="flex flex-wrap gap-4 mt-4">
              {getCtas().map((cta) => (
                <Link
                  key={cta.href}
                  href={cta.href}
                  className={`border-2 px-4 py-2 text-sm transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 ${
                    cta.primary
                      ? "border-accent bg-accent text-on-accent shadow-[4px_4px_0_0_var(--color-foreground)]"
                      : "border-foreground shadow-[4px_4px_0_0_var(--color-accent)]"
                  }`}
                >
                  <span aria-hidden="true">[ </span>
                  <span>{cta.label}</span>
                  <span aria-hidden="true"> ]</span>
                </Link>
              ))}
            </nav>

            <Prompt>cat skills.md</Prompt>
            <dl className="mt-4 grid gap-4">
              {content.home.featureCards.map((card) => (
                <div key={card.title} className="grid md:grid-cols-[16rem_1fr] gap-1 md:gap-6">
                  <dt>
                    <h2 className="text-accent text-base font-semibold">{card.title}</h2>
                  </dt>
                  <dd className="text-sm text-muted">{card.description}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="relative border-t-2 md:border-t-0 md:border-l-2 border-border min-h-64">
            <TerminalArt seed={genome.seed} className="absolute inset-0" />
          </div>
        </div>

        {posts.length > 0 && (
          <section className="border-t-2 border-border p-6 md:p-10">
            <div className="flex items-baseline justify-between">
              <h2 className="text-sm text-muted font-normal">
                <span aria-hidden="true" className="text-accent">{"# "}</span>
                <span>Recent Posts</span>
              </h2>
              <Link href="/blog" className="text-sm text-muted hover:text-accent">
                View all &rarr;
              </Link>
            </div>
            <ul className="mt-4">
              {posts.map((post) => (
                <li key={post.slug}>
                  <Link
                    href={`/blog/${post.slug}`}
                    className="group flex items-center gap-4 py-2 hover:bg-accent/10 -mx-2 px-2"
                  >
                    <time className="text-xs text-muted shrink-0">{post.date}</time>
                    <PostSigil slug={post.slug} tags={post.tags} className="w-5 h-5" />
                    <span className="group-hover:text-accent">{post.title}</span>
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
