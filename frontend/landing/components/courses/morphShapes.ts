/**
 * Themed target shapes for the course-art morph. Authored as grid cells
 * (col, row) on the SAME 18×13 / STEP grid as the pattern, so dots can travel
 * from the pattern into these positions on hover. Shared by the home Cta teaser
 * and the catalogue cards.
 */
import { STEP } from './patternDots';

export type MorphShape = 'digits100' | 'glasses' | 'arrowUp';

/** Uniform target dot size (bold, even). */
export const SHAPE_DOT = 7;

type Cell = [number, number];

/** "0" glyph: 5-wide ring, rows 2..10, left column `ox`, right column `ox + 4`. */
function zero(ox: number): Cell[] {
  const cells: Cell[] = [];
  for (let c = ox + 1; c <= ox + 3; c += 1) {
    cells.push([c, 2], [c, 10]);
  }
  for (let r = 3; r <= 9; r += 1) {
    cells.push([ox, r], [ox + 4, r]);
  }
  return cells;
}

/** "1" glyph: stem at `ox + 2`, top flag and a small base. */
function one(ox: number): Cell[] {
  const cells: Cell[] = [];
  for (let r = 2; r <= 10; r += 1) cells.push([ox + 2, r]);
  cells.push([ox + 1, 3], [ox + 1, 10], [ox + 3, 10]);
  return cells;
}

const CELLS: Record<MorphShape, Cell[]> = {
  // "100" — a perfect score
  digits100: [...one(1), ...zero(7), ...zero(13)],
  // glasses — two ring lenses, a bridge and short temple arms
  glasses: [
    [3, 4],
    [4, 4],
    [5, 4],
    [3, 8],
    [4, 8],
    [5, 8],
    [2, 5],
    [2, 6],
    [2, 7],
    [6, 5],
    [6, 6],
    [6, 7],
    [12, 4],
    [13, 4],
    [14, 4],
    [12, 8],
    [13, 8],
    [14, 8],
    [11, 5],
    [11, 6],
    [11, 7],
    [15, 5],
    [15, 6],
    [15, 7],
    [7, 5],
    [8, 5],
    [9, 5],
    [10, 5],
    [0, 4],
    [1, 4],
    [16, 4],
    [17, 4],
  ],
  // arrow that rises, dips a little, then rises again to an up-right head
  arrowUp: [
    [1, 9],
    [2, 8],
    [3, 7],
    [4, 6],
    [5, 5], // rise 1
    [6, 6],
    [7, 7],
    [8, 6], // small dip
    [9, 5],
    [10, 4],
    [11, 3],
    [12, 2], // rise 2 to the tip
    [12, 3],
    [12, 4],
    [11, 2],
    [10, 2], // arrowhead
  ],
};

/** Which shape each course morphs into (undefined → no morph, plain pattern). */
const COURSE_SHAPE: Record<string, MorphShape> = {
  'ege-full-2027': 'digits100',
  'ege-part2-2027': 'glasses',
  'ege-intensive-2027': 'arrowUp',
};

export function courseShape(id: string): MorphShape | undefined {
  return COURSE_SHAPE[id];
}

export interface ShapeDot {
  x: number;
  y: number;
}

/** Target dot centres for a shape, in the pattern's coordinate space. */
export function shapeDots(shape: MorphShape): ShapeDot[] {
  return CELLS[shape].map(([c, r]) => ({
    x: c * STEP + (STEP - SHAPE_DOT) / 2,
    y: r * STEP + (STEP - SHAPE_DOT) / 2,
  }));
}
