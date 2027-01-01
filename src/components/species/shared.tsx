/**
 * Shared pieces for the species homepages.
 *
 * Every species composes the same content (name, tagline, calls to
 * action, feature cards, recent posts, generated art) in its own way.
 * This module holds the content-side logic so the species files are
 * pure composition.
 */
import { ArrowLeftRight, Shield, Building2 } from "lucide-react";
import GenerativeHero from "@/components/GenerativeHero";
import DriftLayer from "@/components/DriftLayer";
import { siteConfig, cvSlug, cvDisplayLabel } from "@/lib/siteConfig";
import type { BlogPost } from "@/lib/blog";
import type { Genome } from "@/lib/genome/genome";
import { getSpecies } from "@/lib/genome/species";

export interface SpeciesHomeProps {
  genome: Genome;
  /** Newest first; already limited to what the homepage shows. */
  posts: BlogPost[];
}

export interface Cta {
  href: string;
  label: string;
  primary: boolean;
}

/** Calls to action, in order. The first enabled one is primary. */
export function getCtas(): Cta[] {
  const { sections } = siteConfig;
  const items = [
    sections.projects && { href: "/projects", label: "View Projects" },
    sections.about && { href: "/about", label: "About Me" },
    sections.cv && { href: `/${cvSlug}`, label: `View ${cvDisplayLabel}` },
  ].filter((x): x is { href: string; label: string } => Boolean(x));
  return items.map((item, i) => ({ ...item, primary: i === 0 }));
}

/** Map icon identifiers from content.json to Lucide icon components. */
export const featureIcons: Record<string, React.ReactNode> = {
  integration: <ArrowLeftRight className="w-5 h-5" />,
  security: <Shield className="w-5 h-5" />,
  architecture: <Building2 className="w-5 h-5" />,
};

interface HeroArtProps {
  genome: Genome;
  className?: string;
  lines?: number;
  weight?: number;
}

/** Aurora's artwork: the flow field plus the drifting lines. No other style may use it. */
export function HeroArt({ genome, className = "", lines, weight }: HeroArtProps) {
  return (
    <div data-testid="hero-art" data-art="flow" aria-hidden="true" className={`pointer-events-none ${className}`}>
      <GenerativeHero seed={genome.seed} lines={lines} weight={weight} className="absolute inset-0 w-full h-full" />
      <DriftLayer
        seed={genome.seed}
        accentHue={genome.accentHue}
        chroma={genome.chroma}
        weight={weight}
        lines={getSpecies(genome.species).motion === "lines"}
      />
    </div>
  );
}
