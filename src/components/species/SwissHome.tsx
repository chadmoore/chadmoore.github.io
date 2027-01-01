/**
 * Swiss species — the International Typographic Style.
 *
 * An asymmetric twelve-column grid: the name set huge and flush left,
 * one thick accent rule, the standfirst and links hung in the narrow
 * column, skills as numbered columns and posts as a dated list. The
 * art sits as one square block in the grid, like a photo in a layout.
 */
import Link from "next/link";
import { siteConfig } from "@/lib/siteConfig";
import { content } from "@/lib/content";
import { formatPostDate } from "@/lib/dates";
import PostSigil from "@/components/PostSigil";
import { SwissArt } from "@/components/art";
import { getCtas, type SpeciesHomeProps } from "./shared";

const number = (i: number) => String(i + 1).padStart(2, "0");

export default function SwissHome({ genome, posts }: SpeciesHomeProps) {
  return (
    <div className="max-w-6xl mx-auto px-6 py-12 md:py-20">
      <section className="grid md:grid-cols-12 gap-x-6 gap-y-8">
        <p className="md:col-span-12 text-sm font-medium">{content.home.greeting}</p>
        <h1 className="md:col-span-12 font-display font-bold text-[clamp(3.5rem,12vw,10rem)] leading-[0.85] tracking-[-0.05em]">
          {siteConfig.name}
        </h1>
        <div className="md:col-span-12 h-3 bg-accent" />
        <div className="md:col-span-4 aspect-square relative overflow-hidden bg-surface">
          <SwissArt seed={genome.seed} className="absolute inset-0" />
        </div>
        <div className="md:col-span-5 md:col-start-6 flex flex-col justify-between gap-8">
          <p className="text-2xl md:text-3xl font-medium leading-tight tracking-tight">{siteConfig.tagline}</p>
          <nav className="flex flex-col border-t-2 border-foreground">
            {getCtas().map((cta) => (
              <Link
                key={cta.href}
                href={cta.href}
                className={`flex justify-between border-b border-foreground/30 py-3 font-medium hover:text-accent transition-colors ${
                  cta.primary ? "text-accent" : ""
                }`}
              >
                {cta.label}
                <span aria-hidden="true">&rarr;</span>
              </Link>
            ))}
          </nav>
        </div>
      </section>

      <section className="grid md:grid-cols-3 gap-6 mt-20">
        {content.home.featureCards.map((card, i) => (
          <article key={card.title} className="border-t-2 border-foreground pt-4">
            <p className="text-5xl font-bold tracking-tighter text-accent">{number(i)}</p>
            <h2 className="font-display font-bold text-xl mt-6">{card.title}</h2>
            <p className="text-muted mt-2 leading-relaxed">{card.description}</p>
          </article>
        ))}
      </section>

      {posts.length > 0 && (
        <section className="grid md:grid-cols-12 gap-6 mt-20 border-t-2 border-foreground pt-4">
          <div className="md:col-span-3 flex md:flex-col justify-between gap-2">
            <h2 className="font-display font-bold text-xl">Recent Posts</h2>
            <Link href="/blog" className="text-sm font-medium hover:text-accent transition-colors">
              View all &rarr;
            </Link>
          </div>
          <ol className="md:col-span-9">
            {posts.map((post) => (
              <li key={post.slug} className="border-b border-foreground/30 last:border-b-0">
                <Link href={`/blog/${post.slug}`} className="group grid grid-cols-[7rem_1fr_auto] gap-6 py-5 items-start">
                  <time className="text-sm text-muted pt-1">{formatPostDate(post.date)}</time>
                  <span>
                    <span className="block text-xl font-semibold tracking-tight group-hover:text-accent transition-colors">
                      {post.title}
                    </span>
                    <span className="block text-muted mt-1 line-clamp-2">{post.excerpt}</span>
                  </span>
                  <PostSigil slug={post.slug} tags={post.tags} className="w-10 h-10" />
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
