/**
 * The content contract, not a design: every word and link a daily
 * homepage must show, with no layout or artwork, so that nothing here can
 * be copied into a look. It never ships. See docs/daily-design.md.
 */
import { formatPostDate, getCtas, Link, PostSigil, words, type DailyHomeProps } from "@/components/daily/kit";

export default function Home({ posts }: DailyHomeProps) {
  return (
    <div>
      <div data-testid="hero-art" data-art="none" aria-hidden="true">
        <svg viewBox="0 0 1 1" />
      </div>
      <p>{words.greeting}</p>
      <h1>{words.name}</h1>
      <p>{words.tagline}</p>
      <nav>
        {getCtas().map((cta) => (
          <Link key={cta.href} href={cta.href}>
            {cta.label}
          </Link>
        ))}
      </nav>
      {words.skills.map((skill) => (
        <article key={skill.title}>
          <h2>{skill.title}</h2>
          <p>{skill.description}</p>
        </article>
      ))}
      {posts.length > 0 && (
        <section>
          <h2>Recent Posts</h2>
          <Link href="/blog">View all</Link>
          <ul>
            {posts.map((post) => (
              <li key={post.slug}>
                <Link href={`/blog/${post.slug}`}>
                  <PostSigil slug={post.slug} tags={post.tags} />
                  <span>{post.title}</span>
                  <time>{formatPostDate(post.date)}</time>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
