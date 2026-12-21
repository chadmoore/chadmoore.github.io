/**
 * Species homepages, keyed by species id.
 * Adding a species = add it to src/lib/genome/species.ts and add its
 * homepage composition here (the type makes a missing one a compile error).
 */
import type { ComponentType } from "react";
import type { SpeciesId } from "@/lib/genome/species";
import type { SpeciesHomeProps } from "./shared";
import EditorialHome from "./EditorialHome";
import BentoHome from "./BentoHome";
import TerminalHome from "./TerminalHome";
import AuroraHome from "./AuroraHome";
import PosterHome from "./PosterHome";

export const SPECIES_HOMES: Record<SpeciesId, ComponentType<SpeciesHomeProps>> = {
  editorial: EditorialHome,
  bento: BentoHome,
  terminal: TerminalHome,
  aurora: AuroraHome,
  poster: PosterHome,
};
