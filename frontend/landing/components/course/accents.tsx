/**
 * ШАД-style geometric accents for the course page — clean line/dot/checkerboard
 * shapes in brand green (not the card's dither). Fully deterministic (no RNG) so
 * SSR and client render identically; decorative, so `aria-hidden`. Seeded by the
 * course pattern (A–E) for subtle per-course variation while keeping the look.
 */
import type { CoursePattern } from '@/lib/courses';

const GREEN = '#2F5A43';

function seed(pattern?: CoursePattern): number {
  return pattern ? pattern.charCodeAt(0) - 65 : 0; // A→0 … E→4
}

/**
 * Hero accent — a hill, told as a topographic map. Nested isolines (scaled
 * copies of one seeded organic shape, so they nest and never cross) read as a
 * relief; line weight and opacity ramp up toward the centre (outer rings stay
 * visible but light), so the centre reads as the summit. A student starts at the foot
 * of the hill (a node on the outer contour) and a wavy dashed trail climbs to
 * the summit — the journey "с нуля до самого верха". In the brand family via
 * rings (home HeroAccent), 1px hairlines, dotted/dashed paths (DashedRing) and
 * filled nodes (FactArts). Fully deterministic (no RNG → identical SSR/CSR);
 * terrain phases seeded by the course pattern (A–E). Decorative → aria-hidden.
 */
export function DotArc({ pattern, className }: { pattern?: CoursePattern; className?: string }) {
  const cx = 280;
  const cy = 280;
  const R = 250;
  const levels = 10;
  const s = seed(pattern);
  const p1 = 0.6 + s * 0.9;
  const p2 = 2.1 + s * 1.3;
  const p3 = 4.0 + s * 0.5;
  // One shape, shared by every level → contours are pure radial scalings of it,
  // so they always nest and never intersect. Small harmonics keep it organic.
  const shape = (th: number): number =>
    1 + 0.07 * Math.sin(3 * th + p1) + 0.045 * Math.sin(5 * th + p2) + 0.03 * Math.sin(2 * th + p3);
  const ringR = (n: number): number => R * 0.985 * (n / levels);
  const twistAt = (n: number): number => (n * 2 * Math.PI) / 180;

  const lines = [];
  for (let n = 1; n <= levels; n += 1) {
    const baseR = ringR(n);
    const tw = twistAt(n);
    let d = '';
    for (let i = 0; i <= 180; i += 1) {
      const th = (2 * Math.PI * i) / 180;
      const rr = baseR * shape(th + tw);
      d += `${i === 0 ? 'M' : 'L'}${(cx + rr * Math.cos(th)).toFixed(1)} ${(
        cy +
        rr * Math.sin(th)
      ).toFixed(1)} `;
    }
    // Edges → centre gradient: outer rings stay clearly visible but light, with
    // contrast rising steadily inward (bolder + thicker) so the centre reads as
    // the peak.
    const t = n / levels;
    lines.push(
      <path
        key={n}
        d={`${d}Z`}
        fill="none"
        stroke={GREEN}
        strokeOpacity={0.22 + 0.74 * Math.pow(1 - t, 1.15)}
        strokeWidth={0.9 + 0.8 * (1 - t)}
      />,
    );
  }

  // Student at the foot of the hill — the upper-left "~10:30" edge of the outer
  // contour (228° in SVG coords, where 0°=3 o'clock and the y-axis points down).
  const startTh = (228 * Math.PI) / 180;
  const startR = ringR(levels) * shape(startTh + twistAt(levels));
  const sx = cx + startR * Math.cos(startTh);
  const sy = cy + startR * Math.sin(startTh);

  // Wavy dashed trail from the student up to the summit. Sine envelope (zero at
  // both ends) so it attaches cleanly to both nodes; perpendicular offset snakes
  // it left/right like switchbacks up the slope.
  const dx = cx - sx;
  const dy = cy - sy;
  const len = Math.hypot(dx, dy);
  const ux = dx / len;
  const uy = dy / len;
  const amp = 28;
  const waves = 3.2;
  let trail = '';
  for (let i = 0; i <= 140; i += 1) {
    const t = i / 140;
    const off = amp * Math.sin(Math.PI * t) * Math.sin(waves * Math.PI * t);
    const x = sx + dx * t - uy * off;
    const y = sy + dy * t + ux * off;
    trail += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)} `;
  }

  return (
    <svg
      viewBox="0 0 560 560"
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid meet"
      className={className}
    >
      {lines}
      {/* the climb: student at the foot → summit at the centre */}
      <path
        d={trail}
        fill="none"
        stroke={GREEN}
        strokeOpacity={0.7}
        strokeWidth={1.4}
        strokeLinecap="round"
        strokeDasharray="5 7"
      />
      <circle cx={sx} cy={sy} r={5.5} fill={GREEN} />
      <circle cx={cx} cy={cy} r={5} fill={GREEN} />
    </svg>
  );
}

/**
 * Hero accent for the «вторая часть» course — the SAME topographic language as
 * DotArc, but cropped to just the SUMMIT. Nested organic isolines (radial scalings
 * of one seeded shape, so they nest and never cross) bunch toward the centre and
 * the outermost rings run past the frame, so we read only the top of the hill — no
 * foot, no long climb. Says «здесь только верх, самое сложное», the counterpart to
 * the flagship's full-hill climb «с нуля до вершины». Line weight/opacity ramp up
 * inward; a filled node with a thin marker ring pins the peak (echoes the home
 * HeroAccent rings). Fully deterministic (no RNG → identical SSR/CSR); decorative.
 */
export function SummitContours({
  pattern,
  className,
}: {
  pattern?: CoursePattern;
  className?: string;
}) {
  const cx = 280;
  const cy = 280;
  const Rmax = 430; // largest contour overruns the 560 frame → cropped = "just the top"
  const levels = 9;
  const s = seed(pattern);
  const p1 = 0.6 + s * 0.9;
  const p2 = 2.1 + s * 1.3;
  const p3 = 4.0 + s * 0.5;
  const shape = (th: number): number =>
    1 + 0.075 * Math.sin(3 * th + p1) + 0.05 * Math.sin(5 * th + p2) + 0.03 * Math.sin(2 * th + p3);
  // Exponent > 1 bunches the inner rings toward the centre → contour lines crowd
  // where the slope is steepest, so the middle reads as a peak (not a flat target).
  const ringR = (n: number): number => Rmax * Math.pow(n / levels, 1.42);
  const twistAt = (n: number): number => (n * 2 * Math.PI) / 150;

  const lines = [];
  for (let n = 1; n <= levels; n += 1) {
    const baseR = ringR(n);
    const tw = twistAt(n);
    let d = '';
    for (let i = 0; i <= 180; i += 1) {
      const th = (2 * Math.PI * i) / 180;
      const rr = baseR * shape(th + tw);
      d += `${i === 0 ? 'M' : 'L'}${(cx + rr * Math.cos(th)).toFixed(1)} ${(
        cy +
        rr * Math.sin(th)
      ).toFixed(1)} `;
    }
    const t = n / levels; // 0 (centre) … 1 (outer)
    lines.push(
      <path
        key={n}
        d={`${d}Z`}
        fill="none"
        stroke={GREEN}
        strokeOpacity={0.2 + 0.72 * Math.pow(1 - t, 1.1)}
        strokeWidth={0.9 + 0.9 * (1 - t)}
      />,
    );
  }

  return (
    <svg
      viewBox="0 0 560 560"
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid meet"
      className={className}
    >
      {lines}
      {/* the peak — a pinned node with a thin marker ring (home-HeroAccent rings) */}
      <circle cx={cx} cy={cy} r={12} fill="none" stroke={GREEN} strokeOpacity={0.5} strokeWidth={1.2} />
      <circle cx={cx} cy={cy} r={4.5} fill={GREEN} />
    </svg>
  );
}

/**
 * Alternative hero accent for the «вторая часть» course — a SUMMIT told as a
 * ridge crest instead of concentric isolines. Open arch contours (∩) nest down
 * from a single apex at the top; the sides run past the frame, so we read only
 * the crest of the peak (no foot, no full hill). Contours bunch toward the apex
 * (steep near the top), weight/opacity ramp up inward, and a filled node with a
 * thin marker ring pins the summit. Same topographic-map DNA as DotArc but a
 * clearly different silhouette (open ridges, not closed rings). Fully
 * deterministic (no RNG → identical SSR/CSR); decorative → aria-hidden.
 */
export function SummitRidge({
  pattern,
  className,
}: {
  pattern?: CoursePattern;
  className?: string;
}) {
  const cx = 280;
  const apexY = 150;
  const levels = 7;
  const half = 300; // x half-span — runs past the 560 frame so the sides crop off
  const a = 0.003; // parabola steepness; sides fall off-frame → "just the crest"
  const s = seed(pattern);
  const amp = 5 + s * 1.5;
  const freq = 0.018 + s * 0.002;

  // Vertical drop of each crest from the apex, bunched near the top (exponent > 1)
  // so contour lines crowd where the slope is steepest — reads as a peak.
  const dropAt = (n: number): number => 210 * Math.pow((n - 1) / (levels - 1), 1.25);
  const yAt = (n: number, x: number): number =>
    apexY + dropAt(n) + a * (x - cx) * (x - cx) + amp * Math.sin(freq * (x - cx) + n * 0.5);

  const lines = [];
  for (let n = 1; n <= levels; n += 1) {
    let d = '';
    for (let i = 0; i <= 120; i += 1) {
      const x = cx - half + (2 * half * i) / 120;
      d += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${yAt(n, x).toFixed(1)} `;
    }
    const t = (n - 1) / (levels - 1); // 0 (apex) … 1 (base)
    lines.push(
      <path
        key={n}
        d={d}
        fill="none"
        stroke={GREEN}
        strokeOpacity={0.2 + 0.7 * Math.pow(1 - t, 1.05)}
        strokeWidth={0.9 + 0.9 * (1 - t)}
      />,
    );
  }

  const peakY = yAt(1, cx); // node sits exactly on the top crest

  return (
    <svg
      viewBox="0 0 560 560"
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid meet"
      className={className}
    >
      {lines}
      {/* the summit — pinned node with a thin marker ring (home-HeroAccent rings) */}
      <circle
        cx={cx}
        cy={peakY}
        r={12}
        fill="none"
        stroke={GREEN}
        strokeOpacity={0.5}
        strokeWidth={1.2}
      />
      <circle cx={cx} cy={peakY} r={4.5} fill={GREEN} />
    </svg>
  );
}

/**
 * Editorial hero accent for the «вторая часть» course — the high-value second-
 * part task numbers (24 · 25 · 26 · 27) set as a big right-aligned column in thin
 * outlined Inter, brand green. Typography IS the graphic (ШАД editorial), a
 * deliberate break from the line/dot accents. One numeral is filled solid for
 * rhythm (seeded by the course pattern → 25 for part-2). Fully deterministic;
 * decorative → aria-hidden.
 */
export function TaskNumerals({
  pattern,
  className,
}: {
  pattern?: CoursePattern;
  className?: string;
}) {
  const s = seed(pattern);
  const nums = ['24', '25', '26', '27'];
  const solid = s % nums.length; // one numeral filled solid for editorial rhythm
  const x = 500; // right-aligned column, hugs the right like the other accents
  const ys = [136, 266, 396, 526];

  return (
    <svg
      viewBox="0 0 560 560"
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid meet"
      className={className}
    >
      {nums.map((n, i) => {
        const filled = i === solid;
        return (
          <text
            key={n}
            x={x}
            y={ys[i]}
            textAnchor="end"
            fontSize={152}
            fontWeight={600}
            letterSpacing={-5}
            style={{ fontFamily: "var(--font-inter), 'SF Pro Text', system-ui, sans-serif" }}
            fill={filled ? GREEN : 'none'}
            stroke={filled ? 'none' : GREEN}
            strokeWidth={2.2}
          >
            {n}
          </text>
        );
      })}
    </svg>
  );
}

/**
 * Type-specimen hero accent for the «вторая часть» course — the numerals 24 · 25 ·
 * 26 · 27 dressed as a typographer's specimen sheet: a thin vertical ruler (spine
 * with regular ticks + a filled node per line), a faint baseline and cap-height
 * hairline framing each glyph, and the big outlined numbers right-aligned. Reads as
 * a page from a type book — «смотрите, как сделано». All brand green, thin, no fills
 * but one solid numeral for rhythm (seeded by pattern). Deterministic; aria-hidden.
 */
export function TaskSpecimen({
  pattern,
  className,
}: {
  pattern?: CoursePattern;
  className?: string;
}) {
  const s = seed(pattern);
  const nums = ['24', '25', '26', '27'];
  const solid = s % nums.length;
  const x = 508; // right anchor for the numerals
  const ys = [136, 266, 396, 526];
  const spineX = 150;
  const capH = 106; // cap-height line offset above each baseline

  const ticks = [];
  for (let y = 74; y <= 540; y += 26) {
    ticks.push(
      <line
        key={y}
        x1={spineX - 6}
        y1={y}
        x2={spineX}
        y2={y}
        stroke={GREEN}
        strokeOpacity={0.3}
        strokeWidth={1}
      />,
    );
  }

  return (
    <svg
      viewBox="0 0 560 560"
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid meet"
      className={className}
    >
      {/* the specimen spine — a type ruler with regular ticks */}
      <line
        x1={spineX}
        y1={64}
        x2={spineX}
        y2={544}
        stroke={GREEN}
        strokeOpacity={0.45}
        strokeWidth={1.2}
      />
      {ticks}
      {/* per-glyph metrics: baseline (from the spine) + faint cap-height line + node */}
      {ys.map((y, i) => (
        <g key={i}>
          <line
            x1={spineX}
            y1={y}
            x2={x + 8}
            y2={y}
            stroke={GREEN}
            strokeOpacity={0.22}
            strokeWidth={1}
          />
          <line
            x1={330}
            y1={y - capH}
            x2={x + 8}
            y2={y - capH}
            stroke={GREEN}
            strokeOpacity={0.12}
            strokeWidth={1}
          />
          <circle cx={spineX} cy={y} r={4} fill={GREEN} />
        </g>
      ))}
      {/* the numerals */}
      {nums.map((n, i) => {
        const filled = i === solid;
        return (
          <text
            key={n}
            x={x}
            y={ys[i]}
            textAnchor="end"
            fontSize={150}
            fontWeight={600}
            letterSpacing={-5}
            style={{ fontFamily: "var(--font-inter), 'SF Pro Text', system-ui, sans-serif" }}
            fill={filled ? GREEN : 'none'}
            stroke={filled ? 'none' : GREEN}
            strokeWidth={2.2}
          >
            {n}
          </text>
        );
      })}
    </svg>
  );
}

/**
 * Identity hero accent for the «вторая часть» course — a giant thin outlined «2»
 * (вторая часть) is the silhouette; the four task numbers 24–27 sit small in the
 * upper-left void beside it, one emphasised and the rest faded for depth. A bold
 * scale contrast (huge mark vs tiny caption), pure brand green typography. Fully
 * deterministic (emphasis seeded by pattern); decorative → aria-hidden.
 */
export function PartTwoMark({
  pattern,
  className,
}: {
  pattern?: CoursePattern;
  className?: string;
}) {
  const s = seed(pattern);
  const nums = ['24', '25', '26', '27'];
  const emph = s % nums.length;
  const font = "var(--font-inter), 'SF Pro Text', system-ui, sans-serif";

  return (
    <svg
      viewBox="0 0 560 560"
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid meet"
      className={className}
    >
      {/* giant «2» — вторая часть, the hero silhouette */}
      <text
        x={346}
        y={512}
        textAnchor="middle"
        fontSize={560}
        fontWeight={500}
        letterSpacing={-10}
        style={{ fontFamily: font }}
        fill="none"
        stroke={GREEN}
        strokeWidth={2.4}
      >
        2
      </text>
      {/* the second-part task numbers, small, tucked into the upper-left void */}
      {nums.map((n, i) => (
        <text
          key={n}
          x={150}
          y={192 + i * 62}
          textAnchor="end"
          fontSize={42}
          fontWeight={600}
          style={{ fontFamily: font }}
          fill={GREEN}
          fillOpacity={i === emph ? 1 : 0.5}
        >
          {n}
        </text>
      ))}
    </svg>
  );
}

/**
 * Scale-contrast hero accent for the «вторая часть» course — one task number (27,
 * the hardest / most expensive) blown up huge and bled off the right frame edge,
 * with the other three (24 · 25 · 26) as a tidy small column on the left. Pure
 * editorial size play in outlined brand green. Deterministic; decorative →
 * aria-hidden.
 */
export function TaskScaleCrop({ className }: { pattern?: CoursePattern; className?: string }) {
  const font = "var(--font-inter), 'SF Pro Text', system-ui, sans-serif";
  const small = ['24', '25', '26'];

  return (
    <svg
      viewBox="0 0 560 560"
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid meet"
      className={className}
    >
      {/* giant «27» — bled off the right edge */}
      <text
        x={196}
        y={442}
        textAnchor="start"
        fontSize={430}
        fontWeight={600}
        letterSpacing={-12}
        style={{ fontFamily: font }}
        fill="none"
        stroke={GREEN}
        strokeWidth={3}
      >
        27
      </text>
      {/* the other second-part numbers, small, left column */}
      {small.map((n, i) => (
        <text
          key={n}
          x={118}
          y={258 + i * 72}
          textAnchor="end"
          fontSize={46}
          fontWeight={600}
          style={{ fontFamily: font }}
          fill={GREEN}
        >
          {n}
        </text>
      ))}
    </svg>
  );
}

/**
 * Monogram hero accent for the «вторая часть» course — the four task numbers
 * 24 · 25 · 26 · 27 stacked on one anchor and fanned by small rotations, each a
 * faint outline. Their shared «2» overlaps into a dense dark stem while the 4·5·6·7
 * splay out, so the group reads as one abstract typographic mark, not as text. The
 * overlapping strokes self-emphasise the shared structure. Fully deterministic;
 * decorative → aria-hidden.
 */
export function TaskMonogram({ className }: { pattern?: CoursePattern; className?: string }) {
  const font = "var(--font-inter), 'SF Pro Text', system-ui, sans-serif";
  const cx = 300;
  const cy = 300;
  const layers = [
    { n: '24', angle: -6, op: 0.24, w: 2 },
    { n: '25', angle: -2, op: 0.4, w: 2.2 },
    { n: '26', angle: 2, op: 0.56, w: 2.4 },
    { n: '27', angle: 6, op: 0.72, w: 2.7 },
  ];

  return (
    <svg
      viewBox="0 0 560 560"
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid meet"
      className={className}
    >
      {layers.map(({ n, angle, op, w }) => (
        <text
          key={n}
          x={cx}
          y={392}
          textAnchor="middle"
          transform={`rotate(${angle} ${cx} ${cy})`}
          fontSize={300}
          fontWeight={600}
          letterSpacing={-8}
          style={{ fontFamily: font }}
          fill="none"
          stroke={GREEN}
          strokeOpacity={op}
          strokeWidth={w}
        >
          {n}
        </text>
      ))}
    </svg>
  );
}

/**
 * Grid hero accent for the «вторая часть» course — the four task numbers 24 · 25 ·
 * 26 · 27 laid into a 2×2 of rounded tiles (echoing the catalogue cards), each a
 * thin green outline, with the last / hardest (27) as a solid green accent tile with
 * a knocked-out white numeral. Reads as one composed object that balances the hero
 * headline as an image, not a second line of type. Deterministic; aria-hidden.
 */
export function TaskGrid({ className }: { pattern?: CoursePattern; className?: string }) {
  const font = "var(--font-inter), 'SF Pro Text', system-ui, sans-serif";
  const x0 = 60;
  const y0 = 60;
  const block = 440;
  const g = 16; // gap between tiles
  const size = (block - g) / 2; // 212
  const rx = 22; // corner radius ~ card language
  const cells = [
    { n: '24', cx: x0, cy: y0, accent: false },
    { n: '25', cx: x0 + size + g, cy: y0, accent: false },
    { n: '26', cx: x0, cy: y0 + size + g, accent: false },
    { n: '27', cx: x0 + size + g, cy: y0 + size + g, accent: true },
  ];

  return (
    <svg
      viewBox="0 0 560 560"
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid meet"
      className={className}
    >
      {cells.map(({ n, cx, cy, accent }) => (
        <g key={n}>
          <rect
            x={cx}
            y={cy}
            width={size}
            height={size}
            rx={rx}
            fill={accent ? GREEN : 'none'}
            stroke={GREEN}
            strokeOpacity={0.9}
            strokeWidth={1.4}
          />
          <text
            x={cx + size / 2}
            y={cy + size / 2}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={92}
            fontWeight={600}
            letterSpacing={-3}
            style={{ fontFamily: font }}
            fill={accent ? '#fff' : GREEN}
          >
            {n}
          </text>
        </g>
      ))}
    </svg>
  );
}

/**
 * Checkerboard hero accent for the «вторая часть» course — the four task numbers
 * 24 · 25 · 26 · 27 in a 2×2 of rounded tiles, laid CLOCKWISE from the top-left
 * (24 ↖, 25 ↗, 26 ↘, 27 ↙). The 24 / 26 diagonal is solid green with knocked-out
 * white numerals and the two tiles are JOINED into one continuous shape by a waisted
 * neck (no seam); 25 / 27 are thin green outlines with a green numeral — so two
 * numbers read white and two green. Deterministic; aria-hidden.
 */
export function TaskCheckers({ className }: { pattern?: CoursePattern; className?: string }) {
  const font = "var(--font-inter), 'SF Pro Text', system-ui, sans-serif";
  const size = 212; // tile side
  const g = 16; // gutter between tiles
  const rx = 22; // outer corner radius (card language)
  const a = 60; // outer edge (left / top of the whole 2×2)
  const b = a + size; // 272 — inner edge of the TL tile (24)
  const c = b + g; // 288 — inner edge of the BR tile (26)
  const d = c + size; // 500 — outer edge (right / bottom)
  const ins = 22; // where the neck leaves each tile's inner corner, along both edges
  const k = 26; // bézier handle → tangent flare into the pinched waist
  const mid1 = (a + b) / 2; // centre of the TL / BL tiles
  const mid2 = (c + d) / 2; // centre of the TR / BR tiles

  // 24 (TL) + waisted neck + 26 (BR) as ONE continuous outline, so the two greens
  // read as a single shape: outer corners rounded, the two inner corners dropped,
  // and each tile edge flowing tangentially into the neck's concave curve — no seam.
  const green =
    `M${a + rx} ${a} L${b - rx} ${a} A${rx} ${rx} 0 0 1 ${b} ${a + rx} ` +
    `L${b} ${b - ins} C${b} ${b - ins + k} ${c + ins - k} ${c} ${c + ins} ${c} ` +
    `L${d - rx} ${c} A${rx} ${rx} 0 0 1 ${d} ${c + rx} ` +
    `L${d} ${d - rx} A${rx} ${rx} 0 0 1 ${d - rx} ${d} ` +
    `L${c + rx} ${d} A${rx} ${rx} 0 0 1 ${c} ${d - rx} ` +
    `L${c} ${c + ins} C${c} ${c + ins - k} ${b - ins + k} ${b} ${b - ins} ${b} ` +
    `L${a + rx} ${b} A${rx} ${rx} 0 0 1 ${a} ${b - rx} ` +
    `L${a} ${a + rx} A${rx} ${rx} 0 0 1 ${a + rx} ${a} Z`;

  const outlineTile = (x: number, y: number) => (
    <rect
      x={x}
      y={y}
      width={size}
      height={size}
      rx={rx}
      fill="none"
      stroke={GREEN}
      strokeOpacity={0.9}
      strokeWidth={1.4}
    />
  );
  const num = (x: number, y: number, n: string, white: boolean) => (
    <text
      x={x}
      y={y}
      textAnchor="middle"
      dominantBaseline="central"
      fontSize={92}
      fontWeight={600}
      letterSpacing={-3}
      style={{ fontFamily: font }}
      fill={white ? '#fff' : GREEN}
    >
      {n}
    </text>
  );

  return (
    <svg
      viewBox="0 0 560 560"
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid meet"
      className={className}
    >
      {/* outline tiles: 25 (top-right) and 27 (bottom-left) */}
      {outlineTile(c, a)}
      {outlineTile(a, c)}
      {/* the two filled tiles joined into a single shape by the neck */}
      <path d={green} fill={GREEN} />
      {/* numbers: 24 / 26 knocked white out of the green, 25 / 27 in green */}
      {num(mid1, mid1, '24', true)}
      {num(mid2, mid1, '25', false)}
      {num(mid2, mid2, '26', true)}
      {num(mid1, mid2, '27', false)}
    </svg>
  );
}

/**
 * Route hero accent for the «вторая часть» course — the four task numbers 24 · 25 ·
 * 26 · 27 sit at the corners of a square and a directed path runs through them in
 * order (clockwise, three sides), with chevrons marking travel direction. The start
 * (24) is a hollow node, the finish (27) a solid node ringed for emphasis: the logic
 * is «маршрут через сложные задания, от 24 к 27». Reads as a metro-map / flow graph,
 * not a line of type. All brand green, thin. Deterministic; aria-hidden.
 */
export function TaskRoute({ className }: { pattern?: CoursePattern; className?: string }) {
  const font = "var(--font-inter), 'SF Pro Text', system-ui, sans-serif";
  const A = { x: 150, y: 150 }; // 24 — start (top-left)
  const B = { x: 410, y: 150 }; // 25 — top-right
  const C = { x: 410, y: 410 }; // 26 — bottom-right
  const D = { x: 150, y: 410 }; // 27 — finish (bottom-left)
  const route = `M${A.x} ${A.y} L${B.x} ${B.y} L${C.x} ${C.y} L${D.x} ${D.y}`;

  // chevron pointing in travel direction at a segment midpoint
  const chev = (x: number, y: number, dir: 'r' | 'd' | 'l'): string => {
    const s = 10;
    if (dir === 'r') return `M${x - s} ${y - s} L${x} ${y} L${x - s} ${y + s}`;
    if (dir === 'd') return `M${x - s} ${y - s} L${x} ${y} L${x + s} ${y - s}`;
    return `M${x + s} ${y - s} L${x} ${y} L${x + s} ${y + s}`;
  };
  const strokeCommon = {
    stroke: GREEN,
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };
  const labels: [string, number, number][] = [
    ['24', A.x, 120],
    ['25', B.x, 120],
    ['26', C.x, 468],
    ['27', D.x, 468],
  ];

  return (
    <svg
      viewBox="0 0 560 560"
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid meet"
      className={className}
    >
      {/* the route through the three sides */}
      <path d={route} fill="none" strokeOpacity={0.85} {...strokeCommon} />
      {/* direction chevrons at each segment's midpoint */}
      <path d={chev(280, A.y, 'r')} fill="none" {...strokeCommon} />
      <path d={chev(B.x, 280, 'd')} fill="none" {...strokeCommon} />
      <path d={chev(280, C.y, 'l')} fill="none" {...strokeCommon} />
      {/* finish emphasis ring around 27 */}
      <circle cx={D.x} cy={D.y} r={16} fill="none" stroke={GREEN} strokeOpacity={0.4} strokeWidth={1.4} />
      {/* nodes: hollow start (24), solid mids, solid finish (27) */}
      <circle cx={A.x} cy={A.y} r={7} fill="#fff" stroke={GREEN} strokeWidth={2} />
      <circle cx={B.x} cy={B.y} r={6} fill={GREEN} />
      <circle cx={C.x} cy={C.y} r={6} fill={GREEN} />
      <circle cx={D.x} cy={D.y} r={9} fill={GREEN} />
      {/* the numbers */}
      {labels.map(([n, x, y]) => (
        <text
          key={n}
          x={x}
          y={y}
          textAnchor="middle"
          fontSize={44}
          fontWeight={600}
          letterSpacing={-2}
          style={{ fontFamily: font }}
          fill={GREEN}
        >
          {n}
        </text>
      ))}
    </svg>
  );
}

/**
 * Nested-squares hero accent — every ЕГЭ информатики task (1–27) laid on the corners
 * of concentric squares, receding toward the centre like a tunnel (from the sketch
 * IMG_0114). Corners run clockwise TL·TR·BR·BL and each ring's top-left is a multiple
 * of 4, so ring r carries 4r … 4r+3: outer 24–27, then 20–23, 16–19, 12–15, 8–11, 4–7,
 * and the innermost 1–3 (its «0» top-left is skipped — no task 0 — leaving a centre
 * node). Numbers and line weight shrink/fade inward for depth. Deterministic;
 * aria-hidden.
 */
export function TaskNest({ className }: { pattern?: CoursePattern; className?: string }) {
  const font = "var(--font-inter), 'SF Pro Text', system-ui, sans-serif";
  const cx = 280;
  const cy = 280;
  const rings = 7; // r = 0 (inner) … 6 (outer); corner TL = 4r
  const hMin = 44;
  const hMax = 218;
  // Corner radius as a fraction of each square's half-size. The label placement below
  // depends on this, so the numbers re-centre automatically if it changes.
  const corner = 0.28;
  // Even spacing between rings → a clean, regular nesting (no bunching toward the
  // centre that read as «crooked»).
  const half = (r: number): number => hMin + (hMax - hMin) * (r / (rings - 1));
  const opAt = (r: number): number => 0.32 + 0.53 * (r / (rings - 1));

  const squares = [];
  const labels: { task: number; x: number; y: number; fs: number; op: number }[] = [];

  // Counting starts from 0, so the innermost square is a full 0·1·2·3 — no missing
  // corner. Ring r carries 4r … 4r+3, out to 24–27.
  for (let r = 0; r < rings; r += 1) {
    const h = half(r);
    // Corner radius scales with each square's size, so every ring reads as equally
    // rounded — no bunching of «roundness» on the small inner squares that a fixed
    // radius would cause.
    const rx = h * corner;
    squares.push(
      <rect
        key={r}
        x={cx - h}
        y={cy - h}
        width={2 * h}
        height={2 * h}
        rx={rx}
        ry={rx}
        fill="none"
        stroke={GREEN}
        strokeOpacity={opAt(r)}
        strokeWidth={1 + 0.55 * (r / (rings - 1))}
      />,
    );
    const isOuter = r === rings - 1;
    // Each number sits in the gap to the NEXT ring (or, for the outer ring, just
    // outside its corners). A rounded corner eats into the diagonal by
    // (1 - 1/sqrt(2)) * rx ≈ 0.293 * rx, so on the diagonal we pull the label in by
    // that same fraction of the radius to keep it centred in the CLEAR band between
    // the two arcs — without this it lands on the rounded corner it used to clear
    // back when the squares had sharp corners.
    const fs = isOuter ? 28 : 13 + r;
    const rL = isOuter ? h + 6 : ((h + half(r + 1)) / 2) * (1 - 0.293 * corner);
    const op = Math.min(1, opAt(r) + 0.18);
    // corners clockwise from top-left: 4r, 4r+1, 4r+2, 4r+3
    const corners: [number, number][] = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ];
    corners.forEach(([sx, sy], k) => {
      const task = 4 * r + k;
      if (task < 0 || task > 27) return;
      labels.push({ task, x: cx + sx * rL, y: cy + sy * rL, fs, op });
    });
  }

  return (
    <svg
      viewBox="0 0 560 560"
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid meet"
      className={className}
    >
      {squares}
      {labels.map(({ task, x, y, fs, op }) => (
        <text
          key={task}
          x={x}
          y={y}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={fs}
          fontWeight={600}
          letterSpacing={-0.5}
          style={{ fontFamily: font }}
          fill={GREEN}
          fillOpacity={op}
        >
          {task}
        </text>
      ))}
    </svg>
  );
}

/**
 * Four-number hero accent for the «вторая часть» course — just the part-2 task
 * numbers 24 · 25 · 26 · 27, set very large and arranged at the four corners of a
 * square (no frame, no rules). Each digit is DOUBLED: an offset sage outline sits
 * behind a solid deep-green front face, a sticker / offset-print look so the numbers
 * read layered instead of flat. Clockwise from top-left. Deterministic; aria-hidden.
 */
export function TaskFourGrid({ className }: { pattern?: CoursePattern; className?: string }) {
  const font = "var(--font-inter), 'SF Pro Text', system-ui, sans-serif";
  const c = 280; // centre of the 560 viewBox
  const d = 150; // half-diagonal offset → each number lands on a corner of the square
  const fs = 152;
  // clockwise from top-left: 24, 25, 26, 27
  const nums: [string, number, number][] = [
    ['24', -1, -1],
    ['25', 1, -1],
    ['26', 1, 1],
    ['27', -1, 1],
  ];
  const digitProps = {
    textAnchor: 'middle' as const,
    dominantBaseline: 'central' as const,
    fontSize: fs,
    fontWeight: 800,
    letterSpacing: -3,
    style: { fontFamily: font },
  };
  return (
    <svg
      viewBox="0 0 560 560"
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid meet"
      className={className}
    >
      {nums.map(([n, sx, sy]) => {
        const x = c + sx * d;
        const y = c + sy * d;
        return (
          <g key={n}>
            {/* offset outline twin behind */}
            <text x={x + 9} y={y + 9} fill="none" stroke="#93AA9D" strokeWidth={2.5} {...digitProps}>
              {n}
            </text>
            {/* solid front face — muted, less-saturated green */}
            <text x={x} y={y} fill="#556B5D" {...digitProps}>
              {n}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/**
 * «Что получишь» accent for the «вторая часть» course — a search route. One bold
 * orthogonal path descends level by level, choosing a column at each step and sweeping
 * the full width: «перебор → отбор решения», the heart of заданий 25–27. The start is a
 * hollow node, the finish a solid ringed node (= полный балл). Companion to the main
 * course's DashedRing — same green-hairline register; distinct from the hero's
 * TaskCheckers (big numerals). Portrait: CSS confines it to the accent column (so it
 * never overlaps the points) while it fills the text height (top «00» → last line «03»).
 */
export function TaskLattice({ className }: { className?: string }) {
  // waypoints [x, y] — «рваный» serpentine: horizontal shelves of deliberately varied
  // length, linked by short drops; a jagged перебор from the top down to the finish.
  const pts: [number, number][] = [
    [384, 20],
    [62, 93],
    [306, 165],
    [20, 238],
    [498, 311],
    [176, 384],
    [342, 457],
    [46, 529],
    [436, 602],
  ];
  const last = pts.length - 1;

  // orthogonal path: from each waypoint drop straight down, then run across to the next.
  let px = pts[0][0];
  let d = `M${px} ${pts[0][1]}`;
  for (let i = 1; i < pts.length; i += 1) {
    const [x, y] = pts[i];
    d += ` L${px} ${y} L${x} ${y}`;
    px = x;
  }

  return (
    <svg
      viewBox="0 0 560 622"
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="xMinYMin meet"
      className={className}
    >
      {/* the search path, sweeping level to level */}
      <path d={d} stroke={GREEN} strokeWidth={2.8} strokeLinejoin="round" strokeLinecap="round" />

      {/* a node at each turn of the route */}
      {pts.map(([x, y], i) =>
        i === 0 || i === last ? null : (
          <circle key={i} cx={x} cy={y} r={6.5} fill={GREEN} />
        ),
      )}

      {/* start — hollow node */}
      <circle cx={pts[0][0]} cy={pts[0][1]} r={7.5} fill="#fff" stroke={GREEN} strokeWidth={2.8} />

      {/* finish — solid, ringed: полный балл */}
      <circle cx={pts[last][0]} cy={pts[last][1]} r={10} fill={GREEN} />
      <circle
        cx={pts[last][0]}
        cy={pts[last][1]}
        r={16}
        fill="none"
        stroke={GREEN}
        strokeWidth={1.8}
        strokeOpacity={0.55}
      />
    </svg>
  );
}

/**
 * «Коротко о курсе» accent — the ШАД «Интенсивы» left-column motif in brand green:
 * three "comet" signals up top (thin line → growing-dot cluster of varying count)
 * and, below, a broken ring built from three concentric tracks (inner thickest →
 * outer thinnest) filled in a checkerboard, with a gap on the upper-left. 1:1 with
 * the ШАД broken-ring. Deterministic (no RNG → identical SSR/CSR); decorative.
 */
export function DashedRing({ className }: { className?: string }) {
  const cx = 190;
  const cy = 382;
  const rad = (deg: number): number => (deg * Math.PI) / 180;
  const at = (r: number, deg: number): string =>
    `${(cx + r * Math.cos(rad(deg))).toFixed(1)} ${(cy + r * Math.sin(rad(deg))).toFixed(1)}`;
  const tile = (rIn: number, rOut: number, a0: number, a1: number): string =>
    `M${at(rOut, a0)} A${rOut} ${rOut} 0 0 1 ${at(rOut, a1)} L${at(
      rIn,
      a1,
    )} A${rIn} ${rIn} 0 0 0 ${at(rIn, a0)} Z`;

  // Three concentric tracks, inner thickest → outer thinnest, radially adjacent
  // (thin gap between). Present arc runs clockwise from ~11 to ~8 o'clock, leaving a
  // ~90° gap on the upper-left. (SVG y-down: 0°=right, +ve = clockwise, 270°=top.)
  const tracks: [number, number][] = [
    [150, 163], // inner — thickest
    [166, 175], // middle — medium
    [178, 184], // outer — thinnest
  ];
  const START = 242;
  const END = 515;
  const N = 12;
  const ANG_GAP = 1.5;
  const step = (END - START) / N;
  // Checkerboard fill: even columns light the inner + outer tracks (middle dark →
  // a white gap between them), odd columns light only the middle track.
  const cells: string[] = [];
  for (let c = 0; c < N; c += 1) {
    const a0 = START + c * step;
    const a1 = a0 + (step - ANG_GAP);
    for (let t = 0; t < tracks.length; t += 1) {
      if ((c + t) % 2 === 0) cells.push(tile(tracks[t][0], tracks[t][1], a0, a1));
    }
  }

  return (
    <svg
      viewBox="0 0 400 600"
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="xMinYMin meet"
      className={className}
    >
      {/* comet signals — thin lines ending in growing-dot clusters of varying
          count (3 / 1 / 2), staggered, so the column doesn't read as one dot per line */}
      {/* line 1 — long, 3-dot cluster */}
      <line
        x1="6"
        y1="40"
        x2="232"
        y2="40"
        stroke={GREEN}
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <circle cx="244" cy="40" r="2.6" fill={GREEN} />
      <circle cx="256" cy="40" r="3.7" fill={GREEN} />
      <circle cx="272" cy="40" r="7" fill={GREEN} />
      {/* line 2 — short, single head */}
      <line
        x1="150"
        y1="76"
        x2="196"
        y2="76"
        stroke={GREEN}
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <circle cx="210" cy="76" r="6" fill={GREEN} />
      {/* line 3 — medium, 2-dot cluster */}
      <line
        x1="92"
        y1="110"
        x2="178"
        y2="110"
        stroke={GREEN}
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <circle cx="190" cy="110" r="2.6" fill={GREEN} />
      <circle cx="206" cy="110" r="6" fill={GREEN} />
      {/* three-track checkerboard broken ring — the ШАД motif */}
      {cells.map((d, idx) => (
        <path key={idx} d={d} fill={GREEN} />
      ))}
    </svg>
  );
}

/** «Как проходит» accent — a fading radial checkerboard fan (right half-disc). */
export function CheckerFan({
  pattern,
  className,
}: {
  pattern?: CoursePattern;
  className?: string;
}) {
  const s = seed(pattern);
  const cx = 26;
  const cy = 206;
  const r0 = 18;
  const R = 286;
  const rings = 7;
  const sectors = 9;
  const a0 = -Math.PI / 2;
  const a1 = Math.PI / 2;

  const point = (r: number, a: number) => `${cx + r * Math.cos(a)} ${cy + r * Math.sin(a)}`;
  const cells = [];
  for (let i = 0; i < rings; i += 1) {
    const ra = r0 + (R - r0) * (i / rings);
    const rb = r0 + (R - r0) * ((i + 1) / rings);
    for (let j = 0; j < sectors; j += 1) {
      if ((i + j + s) % 2 !== 0) continue;
      const aa = a0 + (a1 - a0) * (j / sectors);
      const ab = a0 + (a1 - a0) * ((j + 1) / sectors);
      const d = `M${point(ra, aa)} A${ra} ${ra} 0 0 1 ${point(ra, ab)} L${point(
        rb,
        ab,
      )} A${rb} ${rb} 0 0 0 ${point(rb, aa)} Z`;
      const op = 0.88 * (1 - i / rings) + 0.08;
      cells.push(<path key={`${i}-${j}`} d={d} fill={GREEN} fillOpacity={op} />);
    }
  }

  return (
    <svg
      viewBox="0 0 320 412"
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid meet"
      className={className}
    >
      {cells}
    </svg>
  );
}
