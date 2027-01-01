/**
 * Editorial species — the homepage as a magazine cover.
 *
 * Masthead-scale name, an italic serif standfirst, features set in
 * ruled columns, and recent posts as a contents page beside a generated
 * "plate". Quiet colour, loud type.
 */
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { siteConfig } from "@/lib/siteConfig";
import { content } from "@/lib/content";
import { formatPostDate } from "@/lib/dates";
import PostSigil from "@/components/PostSigil";
import { EditorialArt } from "@/components/art";
import { getCtas, type SpeciesHomeProps } from "./shared";

export default function EditorialHome({ genome, posts }: SpeciesHomeProps) {
  return (
    <div className="max-w-6xl mx-auto px-6">
      <section className="pt-12 md:pt-20 pb-8 border-b-2 border-foreground">
        <div className="flex items-baseline justify-between text-sm text-muted">
          <p className="font-mono">{content.home.greeting}</p>
          <p className="font-mono" data-generation-label>No. {genome.generation}</p>
        </div>
        <h1 className="font-display text-[clamp(3.25rem,13.5vw,11.5rem)] leading-[0.86] tracking-[-0.035em] mt-4">
          {siteConfig.name}
        </h1>
      </section>

      <section className="grid md:grid-cols-12 gap-10 py-12 border-b border-border">
        <p className="md:col-span-7 font-display italic text-3xl md:text-5xl leading-[1.08] text-foreground">
          {siteConfig.tagline}
        </p>
        <nav className="md:col-span-4 md:col-start-9 self-end flex flex-col">
          {getCtas().map((cta) => (
            <Link
              key={cta.href}
              href={cta.href}
              className={`group flex items-center justify-between border-b border-border py-3 text-lg transition-colors hover:text-accent ${
                cta.primary ? "text-accent" : ""
              }`}
            >
              {cta.label}
              <ArrowUpRight className="w-5 h-5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
          ))}
        </nav>
      </section>

      <section className="grid md:grid-cols-3 border-b border-border md:divide-x divide-border">
        {content.home.featureCards.map((card) => (
          <article key={card.title} className="py-10 md:px-8 first:md:pl-0 last:md:pr-0">
            <h2 className="font-display text-2xl md:text-3xl leading-tight mb-3">{card.title}</h2>
            <p className="text-muted leading-relaxed">{card.description}</p>
          </article>
        ))}
      </section>

      {posts.length > 0 && (
        <section className="grid md:grid-cols-12 gap-10 py-16">
          <div className="md:col-span-4 flex flex-col gap-6">
            <div className="flex items-baseline justify-between">
              <h2 className="font-display text-4xl">Recent Posts</h2>
              <Link href="/blog" className="text-sm text-muted hover:text-accent transition-colors">
                View all &rarr;
              </Link>
            </div>
            <figure className="relative aspect-[4/5] border border-border overflow-hidden">
              <EditorialArt seed={genome.seed} className="absolute inset-0" />
            </figure>
          </div>
          <ol className="md:col-span-8 border-t border-border">
            {posts.map((post) => (
              <li key={post.slug} className="border-b border-border">
                <Link href={`/blog/${post.slug}`} className="group grid grid-cols-[1fr_auto] gap-6 py-8">
                  <div>
                    <time className="font-mono text-xs text-muted">{formatPostDate(post.date)}</time>
                    <span className="block font-display text-3xl md:text-4xl leading-tight mt-2 group-hover:text-accent transition-colors">
                      {post.title}
                    </span>
                    <span className="block text-muted mt-3 line-clamp-2">{post.excerpt}</span>
                  </div>
                  <PostSigil slug={post.slug} tags={post.tags} className="w-14 h-14" />
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
