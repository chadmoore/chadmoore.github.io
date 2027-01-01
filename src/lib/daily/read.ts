/**
 * Reads daily designs from src/daily/ at build time. Server-only.
 *
 * Environment:
 *   DAILY_PREVIEW=<id>  show that design whatever its state (previews)
 *   DAILY_OFF=1         ignore daily designs and run the rotation (the
 *                       deploy's retry when a day's design won't build)
 */
import fs from "fs";
import path from "path";
import {
  isDesignId,
  isLive,
  parseDesign,
  parseHandoff,
  type DailyDesign,
  type Handoff,
  type Parsed,
} from "./design";

export interface DailyFolder {
  design: DailyDesign;
  handoff: Handoff;
  /** The day's own shell styling (style.css), already scoped to the day. */
  css: string;
}

export const DAILY_DIR = path.join("src", "daily");

const dailyDir = () => path.join(process.cwd(), DAILY_DIR);

/** Reads one design folder, or says what is wrong with it. */
export function readDaily(id: string, dir: string = dailyDir()): Parsed<DailyFolder> {
  if (!isDesignId(id)) return { ok: false, problems: [`"${id}" is not a date or a trial id`] };
  const file = (name: string) => path.join(dir, id, name);
  const missing = ["design.json", "handoff.json", "style.css", "Home.tsx"].filter((name) => !fs.existsSync(file(name)));
  if (missing.length > 0) return { ok: false, problems: missing.map((name) => `${name} is missing`) };

  const design = parseDesign(fs.readFileSync(file("design.json"), "utf8"));
  const handoff = parseHandoff(fs.readFileSync(file("handoff.json"), "utf8"));
  const problems = [...(design.ok ? [] : design.problems), ...(handoff.ok ? [] : handoff.problems)];
  if (!design.ok || !handoff.ok) return { ok: false, problems };
  if (design.value.id !== id || handoff.value.id !== id) return { ok: false, problems: [`ids don't match ${id}`] };
  return {
    ok: true,
    value: { design: design.value, handoff: handoff.value, css: fs.readFileSync(file("style.css"), "utf8") },
  };
}

/** The design this build should show on `day`, or null to run the rotation. */
export function activeDaily(day: string, dir: string = dailyDir()): DailyFolder | null {
  if (process.env.DAILY_OFF === "1") return null;
  const preview = process.env.DAILY_PREVIEW;
  const folder = readDaily(preview || day, dir);
  if (preview) {
    if (!folder.ok) throw new Error(`DAILY_PREVIEW=${preview}: ${folder.problems.join("; ")}`);
    return folder.value;
  }
  return folder.ok && isLive(folder.value.handoff, day) ? folder.value : null;
}
