/**
 * PlanArt — геометрия хиро «План». Полностью детерминирована (без RNG →
 * одинаковый SSR/CSR), декоративна/справочна (aria-hidden): данные рядом
 * дублируются числами.
 *  - ReadinessGauge — кольцо из 100 радиальных палочек, закрашено = процент
 *    готовности (первые filled по кругу от верха по часовой). Полный круг: равный
 *    угол даёт одинаковую плотность палочек. Сверх 100% (сделано больше плана) круг
 *    заходит на второй виток — первые (pct−100) палочки перекрашиваются ярче.
 */
import type { ReactElement } from 'react';

const GREEN = '#2f5a43'; // закрашенная часть (данные)
const GREEN_EXTRA = '#2f8f5a'; // второй виток: готовность выше 100%
const FAINT = '#dee2de'; // незакрашенные палочки

export function ReadinessGauge({ pct }: { pct: number }): ReactElement {
  const S = 200;
  const c = S / 2;
  const rOut = 92;
  const rIn = 78;
  const N = 100;
  // Первый виток заполняется до 100%, дальше идёт второй виток тех же палочек.
  const filled = Math.round(clamp01(Math.min(pct, 100) / 100) * N);
  const extra = Math.round(clamp01((pct - 100) / 100) * N);

  const ticks: ReactElement[] = [];
  for (let i = 0; i < N; i += 1) {
    const a = ((-90 + (360 * i) / N) * Math.PI) / 180; // от верха, по часовой
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    const stroke = i < extra ? GREEN_EXTRA : i < filled ? GREEN : FAINT;
    ticks.push(
      <line
        key={i}
        x1={(c + rIn * cos).toFixed(1)}
        y1={(c + rIn * sin).toFixed(1)}
        x2={(c + rOut * cos).toFixed(1)}
        y2={(c + rOut * sin).toFixed(1)}
        stroke={stroke}
        strokeWidth={i < extra ? 2.4 : 1.8}
        strokeLinecap="round"
      />,
    );
  }
  return (
    <svg
      viewBox={`0 0 ${S} ${S}`}
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid meet"
    >
      {ticks}
    </svg>
  );
}

function clamp01(x: number): number {
  return Math.max(0, Math.min(1, x));
}
