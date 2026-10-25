/**
 * Course art that MORPHS on hover: the course's dither-pattern dots travel to
 * the positions of a themed shape (100 / glasses / arrow), land at a uniform
 * size and a per-dot colour. One dot set — each <rect> starts at its pattern
 * position and, when the host element (`.morph-host`) is hovered, translates to
 * a shape position (motion CSS is the global `.morph-dot` primitive in
 * globals.css). Pattern and shape rarely have the same dot count, so we pair
 * them by reading order: the surplus pattern dots simply fade out in place.
 *
 * Used by the home Cta teaser and the catalogue cards.
 */
import type { CSSProperties } from 'react';

import type { CoursePattern } from '@/lib/courses';

import { COLS, GREEN, patternDots, ROWS, STEP } from './patternDots';
import { SHAPE_DOT, shapeDots, type MorphShape } from './morphShapes';

const byReading = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  a.y - b.y || a.x - b.x;

/** On-brand green shades the assembled shape dots take (rest stays plain green). */
const SHAPE_COLORS = ['#2f5a43', '#264735', '#3f7357', '#1f3b2c', '#5b8a70'];
const colorFor = (d: { x: number; y: number }) =>
  SHAPE_COLORS[
    Math.floor(Math.abs(Math.sin(d.x * 12.9 + d.y * 78.2)) * 1000) % SHAPE_COLORS.length
  ];

export function CourseMorphArt({
  pattern,
  shape,
  className,
}: {
  pattern: CoursePattern;
  shape?: MorphShape;
  className?: string;
}) {
  const dots = patternDots(pattern);

  // No target shape → plain static pattern (same as CourseArt).
  if (!shape) {
    return (
      <svg
        viewBox={`0 0 ${COLS * STEP} ${ROWS * STEP}`}
        fill="none"
        aria-hidden="true"
        preserveAspectRatio="xMidYMid meet"
        className={className}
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

  const base = [...dots].sort(byReading);
  const target = [...shapeDots(shape)].sort(byReading);
  const n = Math.max(base.length, target.length);

  const rects = [];
  for (let i = 0; i < n; i += 1) {
    const src = base[i % base.length];
    const restVisible = i < base.length;
    const hoverVisible = i < target.length;

    // Real dots travel to a uniform, coloured shape dot (scale about the SVG
    // origin (0,0) + compensating translate — no transform-box/fill-box, so it
    // stays correct under browser zoom). Surplus pattern dots (more pattern dots
    // than shape dots) DON'T move — they just fade out in place at the very
    // start, so nothing gets yanked into the shape at the end of the morph.
    let tx = 0;
    let ty = 0;
    let s = 1;
    let color = GREEN;
    let delay = 0;
    if (hoverVisible) {
      const dst = target[i];
      s = SHAPE_DOT / src.size;
      tx = dst.x + SHAPE_DOT / 2 - s * (src.x + src.size / 2);
      ty = dst.y + SHAPE_DOT / 2 - s * (src.y + src.size / 2);
      color = colorFor(dst);
      delay = i * 3;
    }
    const style = {
      '--tx': `${tx}px`,
      '--ty': `${ty}px`,
      '--s': `${s}`,
      '--o0': `${restVisible ? (src.faded ? 0.45 : 1) : 0}`,
      '--o1': `${hoverVisible ? 1 : 0}`,
      '--c1': color,
      '--di': `${delay}ms`,
    } as CSSProperties;

    rects.push(
      <rect
        key={i}
        className="morph-dot"
        x={src.x}
        y={src.y}
        width={src.size}
        height={src.size}
        rx={1}
        style={style}
      />,
    );
  }

  return (
    <svg
      viewBox={`0 0 ${COLS * STEP} ${ROWS * STEP}`}
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid meet"
      className={className}
    >
      {rects}
    </svg>
  );
}
