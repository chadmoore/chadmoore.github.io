/**
 * The Gatehouse: the page is the front of a building seen from above.
 *
 * The building stands beside the text on wide screens, its storeys in the
 * same order as the skills: frontend on top, analytics in the middle,
 * identity at the gate. Each skill carries a piece of its storey. Posts
 * lie below ground, in the foundation the building stands on.
 */
import { formatPostDate, getCtas, Link, PostSigil, words, type DailyHomeProps } from "@/components/daily/kit";
import Art from "./Art";
import Emblem from "./Emblem";

function Intro() {
  return (
    <div className="relative z-10">
      <p className="text-lg lg:text-xl">{words.greeting}</p>
      <h1 className="font-display font-semibold text-[clamp(2.9rem,15.4vw,7.5rem)] lg:text-[clamp(5.5rem,9vw,7.2rem)] leading-[0.95] tracking-[-0.045em] -ml-0.5 lg:-ml-1 mt-1 whitespace-nowrap">
        {words.name}
      </h1>
      <p className="text-xl lg:text-2xl leading-snug mt-4 lg:mt-5 max-w-[24ch] lg:max-w-none text-balance">{words.tagline}</p>
      <nav className="flex flex-wrap items-center gap-3 mt-6 lg:mt-8">
        {getCtas().map((cta) => (
          <Link key={cta.href} href={cta.href} className={`door ${cta.primary ? "door-open" : ""}`}>
            {cta.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}

function Skills() {
  return (
    <section className="grid gap-9 lg:gap-8 mt-10 lg:mt-16 lg:w-[46%]">
      {words.skills.map((skill, i) => (
        <article key={skill.title} className="flex gap-5 lg:gap-6 items-start">
          <Emblem index={i} />
          <div>
            <h2 className="font-display font-semibold text-2xl lg:text-[1.7rem] leading-tight tracking-[-0.02em]">{skill.title}</h2>
            <p className="text-muted mt-2 leading-relaxed">{skill.description}</p>
          </div>
        </article>
      ))}
    </section>
  );
}

function Posts({ posts }: Pick<DailyHomeProps, "posts">) {
  return (
    <section className="foundation mt-14 lg:mt-10">
      <div className="max-w-[1200px] mx-auto px-6 py-12 lg:py-14">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display font-semibold text-3xl tracking-[-0.02em]">Recent Posts</h2>
          <Link href="/blog" className="underline underline-offset-4 decoration-1 hover:decoration-2">
            View all
          </Link>
        </div>
        <ul className="grid lg:grid-cols-2 gap-x-12 mt-6">
          {posts.map((post) => (
            <li key={post.slug} className="stone-line">
              <Link href={`/blog/${post.slug}`} className="group flex items-center gap-5 py-5">
                <PostSigil slug={post.slug} tags={post.tags} />
                <span>
                  <span className="block text-lg lg:text-xl font-medium leading-snug group-hover:underline underline-offset-4">{post.title}</span>
                  <time dateTime={post.date} className="block text-sm text-muted mt-1">
                    {formatPostDate(post.date)}
                  </time>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default function Home({ genome, posts }: DailyHomeProps) {
  return (
    <>
      <div className="relative max-w-[1200px] mx-auto px-6 pt-10 lg:pt-14 lg:pb-6">
        <Intro />
        <div
          data-testid="hero-art"
          data-art="gatehouse"
          aria-hidden="true"
          className="pointer-events-none mt-2 -mx-2 sm:mx-auto sm:max-w-xl lg:m-0 lg:max-w-none lg:absolute lg:right-0 lg:top-4 lg:w-[53%]"
        >
          <Art seed={genome.seed} />
        </div>
        <Skills />
      </div>
      {posts.length > 0 && <Posts posts={posts} />}
    </>
  );
}
