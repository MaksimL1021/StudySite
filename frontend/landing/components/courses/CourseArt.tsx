/**
 * Decorative geometric "dither" motif for a course card — a direct port of the
 * design mockup's generator (genpat.py). Each course has one of five fixed
 * shapes (A–E); within a shape, dot size grows toward the dense core and a hash
 * dither thins/fades the edges. Fully deterministic (no RNG) so SSR and client
 * render identically. Dot generation lives in ./patternDots (shared with the
 * Cta morph so both start from the same positions).
 */
import type { CoursePattern } from '@/lib/courses';

import { COLS, GREEN, patternDots, ROWS, STEP } from './patternDots';

/**
 * @param className when provided, drives sizing from CSS (used by the course-page
 *   hero at a larger scale); when omitted, the card's default inline sizing applies.
 */
export function CourseArt({ pattern, className }: { pattern: CoursePattern; className?: string }) {
  const dots = patternDots(pattern);

  return (
    <svg
      viewBox={`0 0 ${COLS * STEP} ${ROWS * STEP}`}
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid meet"
      className={className}
      style={
        className
          ? undefined
          : { width: '46%', maxWidth: 185, height: 'auto', alignSelf: 'flex-end', flex: 'none' }
      }
    >
      {dots.map((d, k) => (
        <rect
          key={k}
          x={d.x}
          y={d.y}
          width={d.size}
          height={d.size}
          rx={1}
          fill={GREEN}
          fillOpacity={d.faded ? 0.45 : 1}
        />
      ))}
    </svg>
  );
}
