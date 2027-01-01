/**
 * Neo-brutal species — thick outlines and hard shadows.
 *
 * Every block is a flat slab with a heavy outline and an offset shadow,
 * like stickers on a wall. The name sits on a solid accent slab, the
 * art in its own framed window, and buttons press down when pointed at.
 */
import Link from "next/link";
import { siteConfig } from "@/lib/siteConfig";
import { content } from "@/lib/content";
import { formatPostDate } from "@/lib/dates";
import PostSigil from "@/components/PostSigil";
import { BrutalArt } from "@/components/art";
import { featureIcons, getCtas, type SpeciesHomeProps } from "./shared";

const slab = "border-[3px] border-foreground rounded-lg shadow-[6px_6px_0_0_var(--color-foreground)]";
const press = "transition-[transform,box-shadow] hover:translate-x-[3px] hover:translate-y-[3px] hover:shadow-[3px_3px_0_0_var(--color-foreground)]";

export default function BrutalHome({ genome, posts }: SpeciesHomeProps) {
  return (
    <div className="max-w-6xl mx-auto px-5 py-10 md:py-16 flex flex-col gap-10">
      <section className="grid md:grid-cols-[1.6fr_1fr] gap-8">
        <div className={`${slab} bg-accent text-on-accent p-6 md:p-10 flex flex-col justify-between gap-10`}>
          <p className="font-bold uppercase tracking-wide text-sm">{content.home.greeting}</p>
          <div>
            <h1 className="font-display font-extrabold text-[clamp(3rem,9vw,7rem)] leading-[0.9] tracking-tight">
              {siteConfig.name}
            </h1>
            <p className="text-xl md:text-2xl font-semibold mt-5 max-w-lg">{siteConfig.tagline}</p>
          </div>
        </div>
        <div className="flex flex-col gap-6">
          <div className={`${slab} bg-surface relative overflow-hidden min-h-[12rem] flex-1`}>
            <BrutalArt seed={genome.seed} className="absolute inset-0 p-3" />
          </div>
          <nav className="grid gap-4">
            {getCtas().map((cta) => (
              <Link
                key={cta.href}
                href={cta.href}
                className={`${slab} ${press} px-5 py-3 font-bold text-lg flex justify-between ${
                  cta.primary ? "bg-foreground text-background" : "bg-background"
                }`}
              >
                {cta.label}
                <span aria-hidden="true">&rarr;</span>
              </Link>
            ))}
          </nav>
        </div>
      </section>

      <section className="grid md:grid-cols-3 gap-8">
        {content.home.featureCards.map((card) => (
          <article key={card.title} className={`${slab} bg-background p-6`}>
            <span className="inline-flex w-10 h-10 items-center justify-center border-[3px] border-foreground rounded-md bg-accent text-on-accent">
              {featureIcons[card.icon] ?? null}
            </span>
            <h2 className="font-display font-extrabold text-xl mt-5">{card.title}</h2>
            <p className="mt-2 leading-relaxed">{card.description}</p>
          </article>
        ))}
      </section>

      {posts.length > 0 && (
        <section className={`${slab} bg-surface p-6 md:p-8`}>
          <div className="flex items-baseline justify-between mb-6">
            <h2 className="font-display font-extrabold text-3xl">Recent Posts</h2>
            <Link href="/blog" className="font-bold underline underline-offset-4 decoration-[3px] hover:text-accent">
              View all &rarr;
            </Link>
          </div>
          <div className="grid md:grid-cols-2 gap-6">
            {posts.map((post) => (
              <Link key={post.slug} href={`/blog/${post.slug}`} className={`${slab} ${press} bg-background p-5 flex gap-4`}>
                <PostSigil slug={post.slug} tags={post.tags} className="w-12 h-12 shrink-0" />
                <span>
                  <span className="block font-bold text-lg leading-snug">{post.title}</span>
                  <time className="block text-sm font-semibold mt-1">{formatPostDate(post.date)}</time>
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
