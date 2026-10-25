'use client';

import { type RouteBlock } from '@/lib/plan-data';
import { type useRealPlan } from '@/lib/plan-real';
import { getCard } from '@/lib/numbers-data';

import styles from './NumbersReadiness.module.css';

/**
 * Готовность курса по номерам: сам номер и есть индикатор. Цифры залиты зелёным
 * снизу ровно на долю пройденных работ номера (все КР и ДЗ), непройденная часть
 * остаётся приглушённой. Номер залит целиком только когда отмечены ВСЕ его работы.
 *
 * Заменяет кольцо общей готовности и линейку объёма на коротких курсах (вторая
 * часть): когда номеров четыре, честнее показать каждый, чем одну усреднённую цифру.
 *
 * Как устроено: глифы работают маской, под ней две плашки — приглушённая подложка и
 * зелёная, которая едет вверх по `transform` с `transition`, поэтому галочка в
 * маршруте плавно доводит уровень, а не перерисовывает его скачком. Первый рендер
 * (и SSR) идёт с пустым прогрессом, значит после загрузки отметок цифры наливаются
 * сами: отдельная анимация появления не нужна.
 *
 * ГРАБЛИ (проверено рендером в WebKit): контур цифры (`fill:none` + `stroke`) сюда
 * не годится, хотя и решал бы читаемость на малом прогрессе. Глифы Inter собраны из
 * НАЛОЖЕННЫХ контуров: при заливке их границы не видны, а обводка рисует каждую, и
 * внутри «4» появляются лишние прямоугольники. Читаемость держим цветом подложки.
 */

/** Кадр в единицах viewBox. */
const W = 140;
const H = 120;

/** Высота прописной у Inter (capHeight 1490 / unitsPerEm 2048). Цифры набраны по
 *  прописной, поэтому заливка считается по этой полосе, а НЕ по высоте кадра: иначе
 *  номер выглядел бы полным уже на трёх четвертях отметок. */
const CAP_RATIO = 0.7275;

/** Оптический выступ круглых цифр за полосу прописных. У «5», «6», «9», «0» низ
 *  скруглён и заходит ПОД базовую линию (а верх, наоборот, чуть выше прописной), и
 *  без запаса пустой номер показывал внизу тонкую зелёную полоску, а полный не
 *  докрашивался сверху. Полоса заливки берётся с этим запасом с обеих сторон. */
const OVERSHOOT_RATIO = 0.016;

/** Базовая линия внутри кадра: центрируем полосу цифр по вертикали. */
function baselineOf(fontSize: number): number {
  return H / 2 + CAP_RATIO * fontSize * 0.5;
}

export function NumbersReadiness({
  blocks,
  real,
  python,
  ready,
}: {
  blocks: RouteBlock[];
  real: ReturnType<typeof useRealPlan>;
  python: boolean;
  ready: boolean;
}) {
  return (
    <ul className={styles.row} aria-busy={!ready}>
      {blocks.map((block) => {
        // Реальные блоки номера (КР/ДЗ из скелета + Python своей системой).
        const rec = real.totals([block.id], false, python);
        const you = real.totals([block.id], true, python);
        const total = rec.kr + rec.dz + rec.py;
        const solved = you.kr + you.dz + you.py;
        // Номер без работ проходить нечего: цифра залита целиком, как полоса пустой
        // грани в сетке «Номеров».
        const part = total === 0 ? 1 : solved / total;
        const label = getCard(block.id)?.label ?? `№${block.id}`;
        const digits = label.replace('№', '');
        // Кегль по длине надписи: «24» и «19–21» должны влезать в один кадр, а мерить
        // строку на сервере нечем. Считаем по средней ширине знака Inter 800 (≈0.62em):
        // двузначные упираются в потолок, длинные ужимаются (иначе «19–21» обрезается
        // краями кадра, проверено рендером).
        const fontSize = Math.min(84, (W - 10) / (digits.length * 0.62));
        const baseline = baselineOf(fontSize);
        // Полоса заливки: от низа цифр (базовая линия плюс выступ) до их верха.
        // Верх плашки при нуле отметок стоит НИЖЕ цифр целиком, при всех — выше.
        const over = OVERSHOOT_RATIO * fontSize;
        const bottom = baseline + over;
        const bandHeight = CAP_RATIO * fontSize + over * 2;
        const offset = bottom - part * bandHeight;
        const maskId = `num-fill-${block.id}`;

        return (
          <li key={block.id} className={styles.item}>
            <div className={styles.glyph}>
              <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
                <defs>
                  <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
                    <text
                      className={styles.text}
                      x={W / 2}
                      y={baseline}
                      textAnchor="middle"
                      fontSize={fontSize}
                      fill="#fff"
                    >
                      {digits}
                    </text>
                  </mask>
                </defs>
                <g mask={`url(#${maskId})`}>
                  <rect className={styles.base} x="0" y="0" width={W} height={H} />
                  <rect
                    className={styles.fill}
                    x="0"
                    y="0"
                    width={W}
                    height={H}
                    style={{ transform: `translateY(${offset.toFixed(2)}px)` }}
                  />
                </g>
              </svg>
            </div>
            <span className={styles.count}>
              <b>{solved}</b>
              <span className={styles.of}>/{total}</span>
              <span className="sr-only"> работ пройдено в номере {digits}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
