/**
 * Daily designs — the shape of one day's own homepage.
 *
 * A day can have its own design instead of one dealt by the style
 * rotation. It lives in src/daily/<id>/, is made in turns by two people
 * who never touch the same file at once (docs/daily-design.md), and is
 * described by two small JSON files:
 *
 *   design.json   what the design is: name, idea, layout, artwork,
 *                 motion, motifs, type and palette
 *   handoff.json  whose turn it is, what was done and what is asked next
 *
 * The site uses a day's design only once it is approved; until then, and
 * whenever anything here doesn't read cleanly, that day runs a style
 * from the rotation. Pure functions only; disk access is in read.ts.
 */
import { DISPLAY_FONTS, type DisplayFont } from "@/lib/genome/species";

/** The site's day starts at midnight here, not at midnight UTC. */
export const SITE_TIME_ZONE = "America/New_York";

/** A calendar day, or a trial that can never be published. */
const DAY_ID = /^\d{4}-\d{2}-\d{2}$/;
const TRIAL_ID = /^trial-\d{1,3}$/;

export const isDayId = (id: string): boolean => DAY_ID.test(id) && !Number.isNaN(Date.parse(id));
export const isTrialId = (id: string): boolean => TRIAL_ID.test(id);
export const isDesignId = (id: string): boolean => isDayId(id) || isTrialId(id);

/** The calendar day it is for the site at a moment, YYYY-MM-DD. */
export function siteDay(now: Date = new Date(), timeZone: string = SITE_TIME_ZONE): string {
  // en-CA writes dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone }).format(now);
}

/** The day `days` after an ISO day (negative for before). */
export function addDays(day: string, days: number): string {
  return new Date(Date.parse(`${day}T12:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}

export interface DailyDesign {
  id: string;
  /** Shown in the footer and the archive. */
  name: string;
  /** One sentence: what the page is pretending to be, and why it suits the content. */
  idea: string;
  /** The composition in two to five words, e.g. "departure board rows". */
  layout: string;
  /** How the artwork is drawn, in two to five words, e.g. "interfering wave rings". */
  artwork: string;
  /** What moves and how, or why it stays still. */
  motion: string;
  /** Three to eight things a visitor would name after seeing it. */
  motifs: string[];
  displayFont: DisplayFont;
  hue: number;
  accentHue: number;
  chroma: number;
  radiusRem: number;
}

export const TURNS = ["claude-first", "astra", "claude-finish", "chad", "closed"] as const;
export type Turn = (typeof TURNS)[number];

export interface HandoffNote {
  /** The turn that was finished. */
  turn: Turn;
  /** ISO time. */
  at: string;
  did: string;
  /** What the next one is asked to do. */
  ask: string;
}

export interface Handoff {
  id: string;
  turn: Turn;
  /** True only once the design may run on the live site. */
  approved: boolean;
  log: HandoffNote[];
}

/** A parsed value, or what is wrong with it in plain words. */
export type Parsed<T> = { ok: true; value: T } | { ok: false; problems: string[] };

type Raw = Record<string, unknown>;

function readObject(json: string): Raw | null {
  try {
    const data: unknown = JSON.parse(json);
    return typeof data === "object" && data !== null && !Array.isArray(data) ? (data as Raw) : null;
  } catch {
    return null;
  }
}

const TEXT_LIMITS: Record<string, number> = { name: 32, idea: 240, layout: 60, artwork: 60, motion: 240 };
const NUMBER_RANGES: Record<string, readonly [number, number]> = {
  hue: [0, 360],
  accentHue: [0, 360],
  chroma: [0, 0.25],
  radiusRem: [0, 3],
};

const isText = (value: unknown, max: number): value is string =>
  typeof value === "string" && value.trim().length > 0 && value.length <= max;

function motifProblems(motifs: unknown): string[] {
  const fine = Array.isArray(motifs) && motifs.length >= 3 && motifs.length <= 8 && motifs.every((m) => isText(m, 40));
  return fine ? [] : ["motifs must be three to eight short phrases"];
}

/** Reads design.json. */
export function parseDesign(json: string): Parsed<DailyDesign> {
  const raw = readObject(json);
  if (!raw) return { ok: false, problems: ["design.json is not a JSON object"] };
  const problems = [
    ...(typeof raw.id === "string" && isDesignId(raw.id) ? [] : ["id must be a date or a trial id"]),
    ...Object.entries(TEXT_LIMITS)
      .filter(([key, max]) => !isText(raw[key], max))
      .map(([key, max]) => `${key} must be text of 1 to ${max} characters`),
    ...Object.entries(NUMBER_RANGES)
      .filter(([key, [min, max]]) => !(typeof raw[key] === "number" && raw[key] >= min && raw[key] <= max))
      .map(([key, [min, max]]) => `${key} must be a number from ${min} to ${max}`),
    ...motifProblems(raw.motifs),
    ...(DISPLAY_FONTS.includes(raw.displayFont as DisplayFont)
      ? []
      : [`displayFont must be one of ${DISPLAY_FONTS.join(", ")}`]),
  ];
  return problems.length > 0 ? { ok: false, problems } : { ok: true, value: raw as unknown as DailyDesign };
}

const isNote = (value: unknown): value is HandoffNote => {
  if (typeof value !== "object" || value === null) return false;
  const note = value as Raw;
  return (
    TURNS.includes(note.turn as Turn) &&
    [note.at, note.did, note.ask].every((text) => typeof text === "string" && text.length <= 4000)
  );
};

/** Reads handoff.json. */
export function parseHandoff(json: string): Parsed<Handoff> {
  const raw = readObject(json);
  if (!raw) return { ok: false, problems: ["handoff.json is not a JSON object"] };
  const problems = [
    ...(typeof raw.id === "string" && isDesignId(raw.id) ? [] : ["id must be a date or a trial id"]),
    ...(TURNS.includes(raw.turn as Turn) ? [] : [`turn must be one of ${TURNS.join(", ")}`]),
    ...(typeof raw.approved === "boolean" ? [] : ["approved must be true or false"]),
    ...(Array.isArray(raw.log) && raw.log.every(isNote) ? [] : ["log must be a list of { turn, at, did, ask }"]),
  ];
  return problems.length > 0 ? { ok: false, problems } : { ok: true, value: raw as unknown as Handoff };
}

/** True if the live site may show this design on `day`. */
export function isLive(handoff: Handoff, day: string): boolean {
  return handoff.approved && handoff.turn === "closed" && handoff.id === day && isDayId(handoff.id);
}
