/**
 * Index species — the homepage as a spec sheet.
 *
 * Everything sits in labelled rows: a narrow monospace label column and
 * a wide value column, split by hairline rules, like a datasheet or a
 * well-kept README. The art is a small plate in the name row.
 */
import Link from "next/link";
import { siteConfig } from "@/lib/siteConfig";
import { content } from "@/lib/content";
import { formatPostDate } from "@/lib/dates";
import PostSigil from "@/components/PostSigil";
import { getCtas, HeroArt, type SpeciesHomeProps } from "./shared";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid md:grid-cols-[12rem_1fr] gap-2 md:gap-8 border-b border-border py-6">
      <p className="font-mono text-xs uppercase tracking-[0.14em] text-muted pt-1">{label}</p>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export default function IndexHome({ genome, posts }: SpeciesHomeProps) {
  return (
    <div className="max-w-5xl mx-auto px-6 py-12 md:py-20">
      <div className="border-t-2 border-foreground">
        <Row label={content.home.greeting}>
          <div className="flex items-start justify-between gap-6">
            <h1 className="font-display text-[clamp(2.75rem,8vw,5.5rem)] font-semibold tracking-tight leading-[0.95]">
              {siteConfig.name}
            </h1>
            <div className="relative w-20 h-20 md:w-28 md:h-28 shrink-0 border border-border overflow-hidden">
              <HeroArt genome={genome} className="absolute inset-0 text-accent" lines={20} />
            </div>
          </div>
        </Row>
        <Row label="Role">
          <p className="text-xl md:text-2xl leading-snug">{siteConfig.tagline}</p>
        </Row>
        <Row label="Links">
          <nav className="flex flex-wrap gap-x-8 gap-y-2">
            {getCtas().map((cta) => (
              <Link
                key={cta.href}
                href={cta.href}
                className={`underline underline-offset-4 decoration-1 hover:text-accent transition-colors ${
                  cta.primary ? "text-accent font-medium" : ""
                }`}
              >
                {cta.label}
              </Link>
            ))}
          </nav>
        </Row>
        <Row label="Skills">
          <dl className="grid gap-6">
            {content.home.featureCards.map((card) => (
              <div key={card.title} className="grid md:grid-cols-[16rem_1fr] gap-1 md:gap-6">
                <dt>
                  <h2 className="font-display font-semibold">{card.title}</h2>
                </dt>
                <dd className="text-muted leading-relaxed">{card.description}</dd>
              </div>
            ))}
          </dl>
        </Row>
        {posts.length > 0 && (
          <Row label="Writing">
            <div className="flex items-baseline justify-between mb-3">
              <h2 className="font-display font-semibold">Recent Posts</h2>
              <Link href="/blog" className="font-mono text-xs text-muted hover:text-accent transition-colors">
                View all &rarr;
              </Link>
            </div>
            <ul className="divide-y divide-border border-y border-border">
              {posts.map((post) => (
                <li key={post.slug}>
                  <Link href={`/blog/${post.slug}`} className="group flex items-center gap-4 py-3">
                    <PostSigil slug={post.slug} tags={post.tags} className="w-7 h-7 shrink-0" />
                    <span className="flex-1 group-hover:text-accent transition-colors">{post.title}</span>
                    <time className="font-mono text-xs text-muted">{formatPostDate(post.date)}</time>
                  </Link>
                </li>
              ))}
            </ul>
          </Row>
        )}
      </div>
    </div>
  );
}
