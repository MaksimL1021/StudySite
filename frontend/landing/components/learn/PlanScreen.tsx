'use client';

import { useEffect, useState } from 'react';

import {
  blocksUpTo,
  DEFAULT_SCORE,
  NUMBERS_FOR_SCORE,
  PYTHON_FOR_SCORE,
  WORKS_ESTIMATE_HINT,
  WORKS_FOR_SCORE,
  planProfile,
  readinessPct,
  SCORES,
  type Score,
} from '@/lib/plan-data';
import { usePlanDone } from '@/lib/plan-done';
import { useRealPlan } from '@/lib/plan-real';

import { InfoTip } from '@/components/course/InfoTip';

import { NumbersReadiness } from './NumbersReadiness';
import { ReadinessGauge } from './PlanArt';
import styles from './PlanScreen.module.css';
import { RouteVariants } from './route/RouteVariants';

/**
 * Course-interior «План» — стартовый экран флагманского курса. Хиро открытой
 * композицией, без карточек: сверху во всю ширину тумблер целевого балла (ось),
 * снизу слева кольцо готовности (100 палочек, процент в центре), справа линейка
 * объёма.
 *
 * Владеет двумя кусками пер-юзер-состояния: целевой балл (localStorage, чисто
 * клиентская настройка отображения) и множество пройденных номеров/Python-подблоков
 * (галочки маршрута ниже хиро — namespace `plan` в сервисе progress, через
 * usePlanDone/useCourseProgress). Готовность и линейка считаются из них живьём.
 * Мок-данные в lib/plan-data.
 *
 * Состав экрана зависит от курса (`planProfile`): курс по второй части идёт только по
 * своим номерам, без Python и без шкалы баллов, поэтому у него нет ни оси «Выбери свой
 * балл», ни строки «Python» в объёме. Там же вместо общей готовности и линейки объёма
 * стоят кольца по номерам (`NumbersReadiness`): на четырёх номерах каждый показать
 * честнее, чем одну усреднённую цифру.
 */
export function PlanScreen({ courseId }: { courseId: string }) {
  const profile = planProfile(courseId);
  const scoreKey = `sfc:plan:${courseId}:score`;

  // Первый рендер (и SSR) на дефолтах, чтобы не разошлась гидрация; сохранённые
  // значения подгружаются в эффекте сразу после mount.
  const [score, setScore] = useState<Score>(DEFAULT_SCORE);
  const [scoreReady, setScoreReady] = useState(false);
  // Отметки маршрута живут в общем хуке: то же множество читает страница
  // информационного блока, поэтому галочка там и здесь одна и та же. Python-подблоки
  // маршрута — отдельный неймспейс `python`, тот же, что у страницы «Python»
  // (см. RouteVariants); тут нужен только для счёта готовности/объёма.
  const { done, ready: doneReady, toggle } = usePlanDone(courseId);
  // Готовность и объём — по РЕАЛЬНЫМ блокам номеров (скелет content + отметки works),
  // так же, как на странице номера и в гриде. Маршрут/рубежи/балл — авторские.
  const real = useRealPlan(courseId);
  const ready = scoreReady && doneReady && real.ready;

  useEffect(() => {
    try {
      const s = localStorage.getItem(scoreKey);
      if (s && SCORES.some((o) => o.value === s)) setScore(s as Score);
    } catch {
      /* private mode / bad JSON — fall back to defaults */
    }
    setScoreReady(true);
  }, [scoreKey]);

  const pickScore = (s: Score) => {
    setScore(s);
    try {
      localStorage.setItem(scoreKey, s);
    } catch {
      /* ignore */
    }
  };

  // rec — рекомендованный объём на целевой балл (номера до рубежа), you — всё
  // выполненное по маршруту курса. Оба по реальным блокам (см. useRealPlan). Номера,
  // на которые режется балл, — авторские (plan-data), а их наполнение — реальное.
  const allNumbers = profile.blocks.map((b) => b.id);
  const recNumbers = blocksUpTo(profile, score).map((b) => b.id);
  // Цели у курса со шкалой баллов заданы автором числами (NUMBERS_FOR_SCORE,
  // WORKS_FOR_SCORE, PYTHON_FOR_SCORE), а не выводятся из маршрута. Курс без шкалы
  // баллов берёт всё из маршрута.
  const recRoute = real.totals(recNumbers, false, profile.python);
  const rec = profile.targetScore
    ? {
        ...recRoute,
        num: NUMBERS_FOR_SCORE[score],
        kr: WORKS_FOR_SCORE[score],
        dz: WORKS_FOR_SCORE[score],
        py: profile.python ? PYTHON_FOR_SCORE[score] : 0,
      }
    : recRoute;
  const you = real.totals(allNumbers, true, profile.python);

  // Готовность: четыре категории (Номера, КР, ДЗ, Python) весят поровну, доля каждой
  // обрезана сотней и усреднена (см. readinessPct). Общий процент не превышает 100.
  const pct = readinessPct(you, rec);

  // Строка «Python» — только у курсов, где курс «Python с нуля» вплетён в маршрут.
  // У КР/ДЗ «?» только на баллах, где цель включает оценку недописанных работ.
  const worksHint = profile.targetScore ? WORKS_ESTIMATE_HINT[score] : undefined;
  const figures: { label: string; you: number; rec: number; hint?: Hint }[] = [
    {
      label: 'Номера',
      you: you.num,
      rec: rec.num,
      hint: {
        label: 'Когда номер считается выполненным',
        text: 'Номер считается выполненным, если пройдены все КР, ДЗ и NEW этого номера.',
      },
    },
    {
      label: 'КР',
      you: you.kr,
      rec: rec.kr,
      hint: worksHint ? { label: 'Откуда число КР', text: worksHint } : undefined,
    },
    {
      label: 'ДЗ',
      you: you.dz,
      rec: rec.dz,
      hint: worksHint ? { label: 'Откуда число ДЗ', text: worksHint } : undefined,
    },
    ...(profile.python ? [{ label: 'Python', you: you.py, rec: rec.py }] : []),
  ];

  // Ширина засечки одна на все строки: база — самый длинный ряд полного маршрута
  // курса (реальные блоки), плюс запас, если сделано больше рекомендованного.
  const full = real.totals(allNumbers, false, profile.python);
  const rulerMax = Math.max(
    full.num,
    full.kr,
    full.dz,
    full.py,
    ...figures.map((f) => Math.max(f.you, f.rec)),
  );

  return (
    <div className={styles.page}>
      {/* ───────── Хиро ───────── */}
      <section className={styles.hero} aria-label="План курса">
        <div className={`container ${styles.heroInner}`}>
          {/* Целевой балл — тумблер-ось во всю ширину. Его нет там, где маршрут не
              режется под балл (курс по второй части идёт целиком). */}
          {profile.targetScore ? (
            <div>
              <span className={styles.lbl}>Выбери свой балл</span>
              {/* До чтения localStorage балл равен дефолтному (95+), и если показать
                  ось сразу, она отрисуется на 95+, а через кадр уедет на сохранённый
                  — заливка оси анимирована, поэтому это видно как промотка. Держим
                  место пустым до scoreReady: ось монтируется уже на нужной точке,
                  а на первом монтировании transition не срабатывает. */}
              {scoreReady ? (
                <ScoreAxis value={score} onPick={pickScore} />
              ) : (
                <div className={styles.axisPlaceholder} aria-hidden="true" />
              )}
            </div>
          ) : null}

          {/* Короткий курс (вторая часть): вместо общей готовности и линейки объёма
              кольцо на каждый номер, обводка = доля пройденных работ этого номера. */}
          {profile.numbers !== null ? (
            <div>
              <span className={styles.lbl}>Готовность по номерам</span>
              <NumbersReadiness
                blocks={profile.blocks}
                real={real}
                python={profile.python}
                ready={ready}
              />
            </div>
          ) : (
            /* Снизу: слева кольцо готовности, справа линейка объёма */
            <div className={styles.readRow}>
              <div className={styles.readReady}>
                <span className={styles.lbl}>Готовность</span>
                <div className={styles.ring}>
                  <div className={styles.ringArt}>
                    <ReadinessGauge pct={pct} />
                  </div>
                  <div className={styles.ringCenter} aria-live="polite">
                    <span className={styles.ringNum}>
                      {pct}
                      <span className={styles.ringPc}>%</span>
                    </span>
                  </div>
                </div>
              </div>

              <div className={styles.readVol}>
                <span className={styles.lbl}>Объём маршрута</span>
                <div className={styles.ruler} aria-live="polite" aria-busy={!ready}>
                  {figures.map((f) => (
                    <Metric
                      key={f.label}
                      label={f.label}
                      you={f.you}
                      rec={f.rec}
                      max={rulerMax}
                      hint={f.hint}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ───────── Ниже хиро: маршрут ───────── */}
      <div className="container">
        <section id="roadmap" className={styles.block} aria-label="Маршрут">
          <h2 className={styles.h2}>Маршрут</h2>
          <div className={styles.roadmap} aria-busy={!ready}>
            <RouteVariants courseId={courseId} done={done} onToggle={toggle} />
          </div>
        </section>
      </div>
    </div>
  );
}

/* Целевой балл как ползунок по оси: тонкая прямая с четырьмя точками (65..95),
 * слева 65+, справа 95+. Тянешь — бегунок едет НЕПРЕРЫВНО за пальцем (range со
 * мелким шагом), отпустил — прилипает к ближайшей точке; балл вживую = ближайшая
 * точка. Клик по треку ставит бегунок под курсор, стрелки/Home/End двигают по
 * точкам. По ширине ось совпадает с линейкой объёма ниже. */
function ScoreAxis({ value, onPick }: { value: Score; onPick: (s: Score) => void }) {
  const last = SCORES.length - 1;
  const valueIdx = Math.max(
    0,
    SCORES.findIndex((o) => o.value === value),
  );
  // pos — непрерывная позиция бегунка (0..last). Пока не тянем, держим её ровно
  // на выбранной точке (в т.ч. после загрузки сохранённого балла и после
  // «прилипания» на отпускании).
  const [pos, setPos] = useState(valueIdx);
  const [dragging, setDragging] = useState(false);
  useEffect(() => {
    if (!dragging) setPos(valueIdx);
  }, [valueIdx, dragging]);

  const nearest = Math.round(pos);
  const commit = (i: number) => {
    if (SCORES[i].value !== value) onPick(SCORES[i].value);
  };

  return (
    <div className={`${styles.axis}${dragging ? ` ${styles.dragging}` : ''}`}>
      <div className={styles.axisLine} aria-hidden="true" />
      <div
        className={styles.axisFill}
        aria-hidden="true"
        style={{ width: `calc((100% - 12px) * ${pos} / ${last})` }}
      />
      <div className={styles.axisStops} aria-hidden="true">
        {SCORES.map((o, i) => (
          <span
            key={o.value}
            className={`${styles.stop}${i === nearest ? ` ${styles.stopOn}` : ''}`}
          >
            <span className={styles.dot} />
            <span className={styles.val}>{o.label}</span>
          </span>
        ))}
      </div>
      <input
        type="range"
        className={styles.range}
        min={0}
        max={last}
        step={0.001}
        value={pos}
        onChange={(e) => {
          const v = Number(e.target.value);
          setDragging(true);
          setPos(v);
          commit(Math.round(v));
        }}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
        onBlur={() => setDragging(false)}
        onKeyDown={(e) => {
          const cur = Math.round(pos);
          let next = cur;
          if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = Math.max(0, cur - 1);
          else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = Math.min(last, cur + 1);
          else if (e.key === 'Home') next = 0;
          else if (e.key === 'End') next = last;
          else return;
          e.preventDefault();
          setDragging(false);
          commit(next);
        }}
        aria-label="Целевой балл"
        aria-valuetext={`${SCORES[nearest].value}+`}
      />
      <span
        className={styles.thumb}
        aria-hidden="true"
        style={{ left: `calc(6px + (100% - 12px) * ${pos} / ${last})` }}
      />
    </div>
  );
}

type Hint = { label: string; text: string };

/* Линейка объёма: каждая работа это засечка. Ширина засечки ОДНА на все метрики
 * (единый max по строкам), поэтому строка КР длиннее строки Номера ровно во
 * столько раз, во сколько там больше работы. Нормировать каждую строку на свой
 * максимум нельзя: тогда все станут одной длины и объём исчезнет. */
function Metric({
  label,
  you,
  rec,
  max,
  hint,
}: {
  label: string;
  you: number;
  rec: number;
  max: number;
  hint?: Hint;
}) {
  // Высота задаётся в CSS (.metricBar svg), а не пропорцией: preserveAspectRatio
  // "none" развязывает высоту от ширины строки, иначе тянущийся на всю ширину
  // SVG раздувает засечки по вертикали. h/shortH — внутренние единицы viewBox.
  const unit = 4.4;
  const tick = 2.2;
  const h = 10;
  const shortH = 6;
  const rx = 0.7;
  // Рисуем засечки до max(you, rec): в рамках плана — сделанные полной высотой,
  // несделанные короткие бледные; сверх плана (i >= rec) — «бонусные» засечки
  // ярче, чтобы было видно, что сделано больше рекомендованного.
  const bars: JSX.Element[] = [];
  const total = Math.max(you, rec);
  for (let i = 0; i < total; i += 1) {
    const done = i < you;
    const extra = i >= rec;
    bars.push(
      <rect
        key={i}
        x={+(i * unit).toFixed(1)}
        y={done ? 0 : (h - shortH) / 2}
        width={tick}
        height={done ? h : shortH}
        rx={rx}
        fill={extra ? '#2f8f5a' : '#2f5a43'}
        fillOpacity={done ? (extra ? 1 : 0.92) : 0.2}
      />,
    );
  }
  return (
    <div className={styles.metric}>
      <span className={styles.metricLabel}>
        {label}
        {hint ? (
          <InfoTip label={hint.label} size="sm">
            {hint.text}
          </InfoTip>
        ) : null}
      </span>
      <div className={styles.metricBar}>
        <svg
          viewBox={`0 0 ${(max * unit).toFixed(1)} ${h}`}
          preserveAspectRatio="none"
          fill="none"
          aria-hidden="true"
        >
          {bars}
        </svg>
      </div>
      <span className={styles.metricValue}>
        {/* Левое число зеленеет, когда сделано не меньше, чем нужно (в т.ч. больше).
            Правое (/rec) не трогаем. */}
        <b className={you > 0 && you >= rec ? styles.metricValueDone : undefined}>{you}</b>
        <span className={styles.metricValueRec}>/{rec}</span>
        <span className="sr-only">
          {label}: сделано {you} из {rec}
        </span>
      </span>
    </div>
  );
}
