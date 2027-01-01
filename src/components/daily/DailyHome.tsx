/**
 * Renders a day's own homepage, src/daily/<id>/Home.tsx.
 *
 * Async so that only the chosen day's module is loaded. The bundler
 * resolves the pattern at build time; src/daily/contract/ is always there
 * to match it when no day has a design of its own.
 */
import type { ComponentType } from "react";
import type { SpeciesHomeProps } from "@/components/species/shared";

interface Props extends SpeciesHomeProps {
  id: string;
}

export default async function DailyHome({ id, genome, posts }: Props) {
  const day = (await import(`../../daily/${id}/Home`)) as { default: ComponentType<SpeciesHomeProps> };
  const Home = day.default;
  return <Home genome={genome} posts={posts} />;
}
