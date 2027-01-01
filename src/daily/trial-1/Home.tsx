/**
 * Line Map: the homepage as a transit map.
 *
 * The hero is the map, with the name set like a station sign in the
 * clear corner. The three lines leave the map at the top of the three
 * skill strips, so each skill is the rest of its line. Posts are the
 * stops of a fourth, neutral line.
 */
import { formatPostDate, getCtas, Link, PostSigil, words, type DailyHomeProps } from "@/components/daily/kit";
import Art from "./Art";

const LINES = ["line-1", "line-2", "line-3"];
/** Where each track sits beside the stacked skills on small screens. */
const TRACKS = ["left-[2px]", "left-[18px]", "left-[34px]"];

function Skills() {
  return (
    <section className="grid lg:grid-cols-3">
      {words.skills.map((skill, i) => (
        <article key={skill.title} className="relative pl-[4.5rem] lg:pl-12 pr-0 pb-10 lg:pr-5 lg:pb-0">
          {/* Small screens: this line stops here, the later ones run on. */}
          {LINES.slice(i).map((line, j) => (
            <span
              key={line}
              aria-hidden="true"
              className={`lg:hidden absolute top-0 w-3 bg-current ${line} ${TRACKS[i + j]} ${j === 0 ? "h-4" : "h-full"}`}
            />
          ))}
          <span aria-hidden="true" className={`hidden lg:block absolute left-[1.5625%] top-0 h-4 w-[3.125%] bg-current ${LINES[i]}`} />
          <span
            aria-hidden="true"
            className={`strip-stop map-terminal absolute top-1 ${LINES[i]} ${["left-[-3px]", "left-[13px]", "left-[29px]"][i]} lg:left-[calc(3.125%_-_11px)]`}
          />
          <h2 className="font-display font-bold text-2xl leading-tight tracking-tight">{skill.title}</h2>
          <p className="text-muted mt-3 leading-relaxed max-w-prose">{skill.description}</p>
        </article>
      ))}
    </section>
  );
}

function Posts({ posts }: Pick<DailyHomeProps, "posts">) {
  return (
    <section className="mt-8 lg:mt-20">
      <div className="flex items-baseline justify-between">
        <h2 className="font-display font-bold text-2xl tracking-tight">Recent Posts</h2>
        <Link href="/blog" className="text-sm font-medium hover:text-accent transition-colors">
          View all &rarr;
        </Link>
      </div>
      <ol className="relative mt-8 grid gap-8 lg:gap-6 lg:grid-flow-col lg:auto-cols-fr">
        <li aria-hidden="true" className="absolute bg-foreground left-[6px] top-1 bottom-1 w-1 lg:left-0 lg:right-0 lg:top-[6px] lg:bottom-auto lg:h-1 lg:w-auto" />
        {posts.map((post) => (
          <li key={post.slug} className="relative pl-10 lg:pl-0 lg:pt-10">
            <span aria-hidden="true" className="post-stop absolute left-0 top-1 lg:top-0" />
            <Link href={`/blog/${post.slug}`} className="group flex gap-4 items-start">
              <PostSigil slug={post.slug} tags={post.tags} className="w-10 h-10" />
              <span>
                <time className="block text-sm text-muted">{formatPostDate(post.date)}</time>
                <span className="block text-lg font-semibold leading-snug group-hover:text-accent transition-colors">
                  {post.title}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

export default function Home({ genome, posts }: DailyHomeProps) {
  return (
    <div className="max-w-[1200px] mx-auto px-6 pt-10 lg:pt-0">
      <section className="relative lg:aspect-[1152/600] lg:[container-type:inline-size]">
        <div className="relative z-10 lg:w-[56%] lg:pt-[5.5cqw]">
          <p className="text-lg lg:text-[1.9cqw] font-medium">{words.greeting}</p>
          <h1 className="font-display font-bold text-[clamp(2.75rem,15vw,7rem)] lg:text-[9.6cqw] leading-[0.9] tracking-[-0.05em] mt-1">
            {words.name}
          </h1>
          <p className="text-xl text-balance lg:text-[1.9cqw] leading-snug mt-5 lg:mt-[2cqw] max-w-[28ch] lg:max-w-[34ch]">{words.tagline}</p>
          <nav className="flex flex-wrap gap-3 mt-7 lg:mt-[2.4cqw]">
            {getCtas().map((cta) => (
              <Link
                key={cta.href}
                href={cta.href}
                className={`sign rounded-lg px-3 sm:px-4 py-2.5 text-sm font-semibold ${cta.primary ? "sign-primary" : ""}`}
              >
                <span>{cta.label}</span>
                <span aria-hidden="true"> &rarr;</span>
              </Link>
            ))}
          </nav>
        </div>
        <Art seed={genome.seed} />
      </section>
      <Skills />
      {posts.length > 0 && <Posts posts={posts} />}
    </div>
  );
}
