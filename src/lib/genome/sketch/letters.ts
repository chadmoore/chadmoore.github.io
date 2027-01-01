/**
 * Block capitals for the Sketchbook style, drawn rather than typeset.
 *
 * Each letter is an outline (and its holes) on a 140-unit-tall grid with
 * thick stems, so there is room inside to shade. Only the letters the
 * site's name needs exist; `canLetter` says whether a name can be drawn,
 * and the homepage falls back to ordinary type when it can't.
 */
import { arc, type Pt } from "./pen";

export interface Glyph {
  width: number;
  outline: readonly Pt[];
  holes: readonly (readonly Pt[])[];
}

export const LETTER_HEIGHT = 140;

const GLYPHS: Record<string, Glyph> = {
  A: {
    width: 112,
    outline: [[36, 0], [78, 0], [112, 140], [75, 140], [69, 114], [43, 114], [37, 140], [0, 140]],
    holes: [[[56, 42], [63, 84], [49, 84]]],
  },
  C: {
    width: 104,
    outline: [...arc(56, 70, 56, 72, -38, -322), ...arc(58, 70, 21, 37, -312, -48)],
    holes: [],
  },
  D: {
    width: 108,
    outline: [[0, 0], [44, 0], ...arc(46, 70, 62, 70, -84, 84), [44, 140], [0, 140]],
    holes: [[[37, 34], ...arc(45, 70, 26, 36, -84, 84), [37, 106]]],
  },
  E: {
    width: 88,
    outline: [[0, 0], [86, 0], [84, 33], [37, 33], [37, 54], [76, 54], [75, 84], [37, 84], [37, 107], [88, 107], [87, 140], [0, 140]],
    holes: [],
  },
  H: {
    width: 112,
    outline: [[0, 0], [37, 0], [37, 51], [75, 51], [75, 0], [112, 0], [112, 140], [75, 140], [75, 86], [37, 86], [37, 140], [0, 140]],
    holes: [],
  },
  M: {
    width: 136,
    outline: [[0, 0], [38, 0], [68, 58], [98, 0], [136, 0], [136, 140], [100, 140], [100, 62], [78, 104], [58, 104], [36, 62], [36, 140], [0, 140]],
    holes: [],
  },
  O: {
    width: 120,
    outline: arc(60, 70, 60, 72).slice(0, -1),
    holes: [arc(60, 70, 23, 36).slice(0, -1)],
  },
  R: {
    width: 108,
    outline: [[0, 0], [54, 0], ...arc(56, 46, 46, 46, -84, 56), [108, 140], [67, 140], [44, 93], [37, 93], [37, 140], [0, 140]],
    holes: [[[37, 31], ...arc(50, 46, 16, 15, -84, 84), [37, 61]]],
  },
};

/** True when every letter of the name has a drawn form. */
export const canLetter = (name: string) => [...name.toUpperCase()].every((c) => c === " " || c in GLYPHS);

export const glyph = (char: string): Glyph => GLYPHS[char.toUpperCase()];
