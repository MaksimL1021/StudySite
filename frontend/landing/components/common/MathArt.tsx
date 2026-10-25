/**
 * MathArt — набор геометрических иллюстраций (математика × информатика) в стиле
 * дизайн-системы: brand green, тонкие 1px-линии, точки, минимализм. Полностью
 * детерминированные (без RNG → одинаковый SSR/CSR), декоративные (aria-hidden).
 * Порт из макетов; каждый вид рисуется в едином viewBox 0 0 160 160.
 */
import type { ReactElement } from 'react';

const G = '#2f5a43';
type Pt = [number, number];

export type MathKind = 'fractal' | 'automata' | 'symmetry' | 'field' | 'tensor';

/** Треугольник Серпинского (рекурсия). */
function fractal(): ReactElement[] {
  const out: ReactElement[] = [];
  let k = 0;
  const mid = (u: Pt, v: Pt): Pt => [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2];
  const rec = (p1: Pt, p2: Pt, p3: Pt, d: number): void => {
    if (d === 0) {
      out.push(
        <polygon
          key={k++}
          points={`${p1[0]},${p1[1]} ${p2[0]},${p2[1]} ${p3[0]},${p3[1]}`}
          fill={G}
          fillOpacity={0.85}
        />,
      );
      return;
    }
    rec(p1, mid(p1, p2), mid(p1, p3), d - 1);
    rec(mid(p1, p2), p2, mid(p2, p3), d - 1);
    rec(mid(p1, p3), mid(p2, p3), p3, d - 1);
  };
  rec([80, 4], [4, 160], [156, 160], 5);
  return out;
}

/** Клеточный автомат Rule 30. */
function automata(): ReactElement[] {
  const out: ReactElement[] = [];
  const W = 31;
  const H = 15;
  const cw = 160 / W;
  const oy = 24;
  let row = new Array<number>(W).fill(0);
  row[(W - 1) / 2] = 1;
  let k = 0;
  for (let r = 0; r < H; r += 1) {
    for (let c = 0; c < W; c += 1) {
      if (row[c]) {
        out.push(
          <rect
            key={k++}
            x={+(c * cw).toFixed(2)}
            y={+(oy + r * cw).toFixed(2)}
            width={+(cw - 0.6).toFixed(2)}
            height={+(cw - 0.6).toFixed(2)}
            fill={G}
            fillOpacity={0.9}
          />,
        );
      }
    }
    const nx = new Array<number>(W).fill(0);
    for (let c = 0; c < W; c += 1) {
      const l = row[(c - 1 + W) % W];
      const m = row[c];
      const rr = row[(c + 1) % W];
      nx[c] = l ^ (m | rr) ? 1 : 0;
    }
    row = nx;
  }
  return out;
}

/** Розетка с 8-кратной симметрией (повороты). */
function symmetry(): ReactElement[] {
  const out: ReactElement[] = [];
  const c = 80;
  const n = 8;
  for (let i = 0; i < n; i += 1) {
    out.push(
      <g key={i} transform={`rotate(${(360 * i) / n} ${c} ${c})`}>
        <path
          d={`M${c} ${c} Q ${c + 17} ${c - 30} ${c} ${c - 58} Q ${c - 17} ${c - 30} ${c} ${c}`}
          fill="none"
          stroke={G}
          strokeOpacity={0.75}
          strokeWidth={1.1}
        />
        <circle cx={c} cy={c - 58} r={2} fill={G} />
      </g>,
    );
  }
  out.push(
    <circle
      key="ring"
      cx={c}
      cy={c}
      r={58}
      fill="none"
      stroke={G}
      strokeOpacity={0.22}
      strokeWidth={0.9}
    />,
  );
  out.push(<circle key="hub" cx={c} cy={c} r={2.4} fill={G} />);
  return out;
}

/** Конечное поле: модульная окружность (умножение по модулю). */
function field(): ReactElement[] {
  const out: ReactElement[] = [];
  const n = 48;
  const R = 62;
  const c = 80;
  const k = 2;
  const pt = (i: number): Pt => [
    c + R * Math.cos(-Math.PI / 2 + (2 * Math.PI * i) / n),
    c + R * Math.sin(-Math.PI / 2 + (2 * Math.PI * i) / n),
  ];
  for (let i = 0; i < n; i += 1) {
    const a = pt(i);
    const b = pt((i * k) % n);
    out.push(
      <line
        key={`l${i}`}
        x1={a[0]}
        y1={a[1]}
        x2={b[0]}
        y2={b[1]}
        stroke={G}
        strokeOpacity={0.5}
        strokeWidth={0.65}
      />,
    );
  }
  for (let i = 0; i < n; i += 1) {
    const a = pt(i);
    out.push(<circle key={`d${i}`} cx={a[0]} cy={a[1]} r={1.3} fill={G} fillOpacity={0.9} />);
  }
  return out;
}

/** Тензор: многослойный стек сеток. */
function tensor(): ReactElement[] {
  const out: ReactElement[] = [];
  const gx = 3;
  const cw = 18;
  const offx = 15;
  const offy = 13;
  const ox = 42;
  const oy = 44;
  let k = 0;
  for (let L = 2; L >= 0; L -= 1) {
    const bx = ox + L * offx;
    const by = oy + L * offy;
    const op = 0.35 + (2 - L) * 0.25;
    for (let i = 0; i <= gx; i += 1) {
      out.push(
        <line
          key={k++}
          x1={bx + i * cw}
          y1={by}
          x2={bx + i * cw}
          y2={by + gx * cw}
          stroke={G}
          strokeOpacity={op}
          strokeWidth={1}
        />,
      );
      out.push(
        <line
          key={k++}
          x1={bx}
          y1={by + i * cw}
          x2={bx + gx * cw}
          y2={by + i * cw}
          stroke={G}
          strokeOpacity={op}
          strokeWidth={1}
        />,
      );
    }
  }
  const corners: Pt[] = [
    [0, 0],
    [gx * cw, 0],
    [0, gx * cw],
    [gx * cw, gx * cw],
  ];
  for (let L = 0; L < 2; L += 1) {
    const bx = ox + L * offx;
    const by = oy + L * offy;
    const nx = ox + (L + 1) * offx;
    const ny = oy + (L + 1) * offy;
    corners.forEach((cn, idx) => {
      out.push(
        <line
          key={`c${L}-${idx}`}
          x1={bx + cn[0]}
          y1={by + cn[1]}
          x2={nx + cn[0]}
          y2={ny + cn[1]}
          stroke={G}
          strokeOpacity={0.2}
          strokeWidth={0.8}
        />,
      );
    });
  }
  return out;
}

const RENDER: Record<MathKind, () => ReactElement[]> = {
  fractal,
  automata,
  symmetry,
  field,
  tensor,
};

export function MathArt({ kind, className }: { kind: MathKind; className?: string }): ReactElement {
  return (
    <svg
      viewBox="0 0 160 160"
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid meet"
      className={className}
    >
      {RENDER[kind]()}
    </svg>
  );
}
