/**
 * PostSigil — a small generated glyph unique to each blog post.
 *
 * Built from the post's slug, so it never changes for that post, and
 * coloured by the post's topic (AI / sci-fi / gaming). Posts with no
 * known topic take the genome's accent instead. Static SVG, no JS.
 */
import { sigil } from "@/lib/genome/art";

interface Props {
  slug: string;
  tags: string[];
  className?: string;
}

export default function PostSigil({ slug, tags, className = "w-10 h-10" }: Props) {
  const { hue, paths } = sigil(slug, tags);
  const colorClass = hue === null ? "text-accent" : "";
  const style = hue === null ? undefined : { color: `oklch(0.66 0.15 ${hue})` };

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      className={`shrink-0 ${colorClass} ${className}`}
      style={style}
      fill="none"
      stroke="currentColor"
      strokeWidth={3}
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
