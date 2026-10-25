'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';

import { MathArt } from '@/components/common/MathArt';

import { REVIEWS } from './reviewsData';
import styles from './Reviews.module.css';

/**
 * Страница «Отзывы»: карточки как игральные карты, разложены веером снизу экрана
 * (виден только верх). При наведении/фокусе карта раскрывает полный отзыв окном
 * в правом верхнем углу.
 *
 * Веер строится трансформами: у каждой карты свой угол --rot и смещение по дуге
 * (--x/--y). Карта «100» открыта по умолчанию только при первом открытии страницы;
 * как только пользователь начал водить по вееру (interacted), авто-открытие
 * снимается и дальше окна показываются лишь по наведению. На узких экранах веер
 * раскладывается в вертикальный список раскрытых карт (см. .module.css).
 */
const FAN_RADIUS = 930; // радиус дуги веера, px
const FAN_STEP = 6.6; // угол между соседними картами, deg
// Натуральные габариты разложенного веера (замерены): ширина ~1307px, высота ~560px.
// По ним считаем масштаб, чтобы веер всегда влезал на экран любого размера.
const FAN_WIDTH = 1310;
const FAN_HEIGHT = 560;
// Совпадает с CSS-токеном --maxw (макс. ширина .container). Нужен, чтобы на экранах шире
// --maxw считать контент-края шапки с учётом внешних полей центрированного контейнера.
const MAXW = 2400;
// Максимальная естественная высота окна отзыва (самый длинный отзыв на узком экране), px.
// Фолбэк-высота окна отзыва, если замер в DOM недоступен (SSR / первый кадр), px.
const POPUP_MAX_H = 320;

export function ReviewsSection() {
  const mid = (REVIEWS.length - 1) / 2;
  // Пока пользователь не тронул веер, карта «100» открыта (интро). После первого
  // наведения снимаем интро → авто-открытие больше не возвращается.
  const [interacted, setInteracted] = useState(false);

  // Масштаб веера под размер окна: веер построен на фиксированных пикселях, поэтому на
  // экранах у́же ~1310px он резался по бокам, а на коротких — забирался слишком высоко.
  // Ужимаем его, чтобы влезал по ширине (минус поля) и высоте; крупнее 1:1 не растим.
  const [fanScale, setFanScale] = useState(1);
  // Масштаб окна отзыва: окно привязано к верху (под шапкой). На низких экранах уменьшаем
  // его пропорционально, чтобы оно уместилось между шапкой и веером и не налезало на карты
  // (на высоких экранах = 1, ровно как в референсе).
  const [popScale, setPopScale] = useState(1);
  // Ширина окна отзыва: левый край привязан к карте «91».
  const [popWidth, setPopWidth] = useState<number | null>(null);
  // Тик пересчёта: растёт на каждый ресайз, чтобы эффекты-замеры перезапускались даже когда
  // fanScale не изменился (напр. на широких экранах он всегда = 1).
  const [tick, setTick] = useState(0);
  const leadRef = useRef<HTMLParagraphElement>(null);
  const fanRef = useRef<HTMLUListElement>(null);

  // (1) Масштаб веера — на mount и resize. Веер центрирован (left:50%) → ужимаем до ширины
  // контента шапки, чтобы крайние карты не выходили за «Главная»/«Регистрация»; >1:1 не растим.
  useEffect(() => {
    const fit = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const gutter = Math.min(190, Math.max(22, 0.055 * vw));
      const contentW = Math.min(vw, MAXW) - 2 * gutter;
      // Веер ЗАПОЛНЯЕТ ширину контента шапки (как в референсе веер.png), но не выходит за неё.
      // Потолок 1.2 не даёт картам стать гигантскими на очень широких мониторах.
      const s = Math.min(1.2, contentW / FAN_WIDTH, (vh - 150) / FAN_HEIGHT);
      setFanScale(Math.max(0.45, Number(s.toFixed(3))));
      setTick((t) => t + 1);
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  // (2) Ширина окна — ПОСЛЕ применения масштаба веера (deps: fanScale, tick), поэтому карту
  // «91» замеряем в её реальной позиции. Левый край окна перекрывает карту «91» на 3/4 (её
  // левая четверть остаётся открытой). Ограничения: не заходить на текст лида слева и не
  // выходить за правый край шапки (правый край окна = правый контент-край .container).
  useEffect(() => {
    const vw = window.innerWidth;
    const gutter = Math.min(190, Math.max(22, 0.055 * vw));
    const rightMargin = (vw - Math.min(vw, MAXW)) / 2 + gutter;
    const rightEdge = vw - rightMargin; // правый край окна = правый край шапки

    let targetLeft = rightEdge - 820;
    const c91 = fanRef.current?.querySelector<HTMLElement>('[data-score="91"]');
    if (c91) {
      const r = c91.getBoundingClientRect();
      targetLeft = r.right - 0.72 * r.width; // окно перекрывает карту «91» ~на 3/4 (чуть у́же слева)
    }
    if (leadRef.current) {
      const range = document.createRange();
      range.selectNodeContents(leadRef.current);
      targetLeft = Math.max(targetLeft, range.getBoundingClientRect().right + 16);
    }
    setPopWidth(Math.round(Math.max(440, Math.min(820, rightEdge - targetLeft))));
  }, [fanScale, tick]);

  // (3) Масштаб окна — ПОСЛЕ применения ширины (deps: fanScale, popWidth, tick). Берём
  // фактическую высоту самого высокого окна из DOM (offsetHeight, не зависит от transform),
  // чтобы окно было максимально крупным и при этом гарантированно помещалось между шапкой и
  // веером. На высоких экранах avail большой → масштаб 1 (референс).
  useEffect(() => {
    const vh = window.innerHeight;
    const fanReach = 92 + 238 * fanScale; // веер опущен на 28px (.fan bottom:-28px)
    const fanTopHover = vh - fanReach - 30; // верх карты при наведении (подскок 30px)
    const popTop = Math.min(140, Math.max(96, 0.13 * vh));
    const avail = fanTopHover - popTop - 16;
    const heights = fanRef.current
      ? Array.from(fanRef.current.querySelectorAll<HTMLElement>('[data-full]')).map(
          (el) => el.offsetHeight,
        )
      : [];
    const natH = heights.length ? Math.max(...heights) : POPUP_MAX_H;
    setPopScale(Number(Math.max(0.78, Math.min(1, avail / natH)).toFixed(3)));
  }, [fanScale, popWidth, tick]);

  return (
    <section className={styles.section}>
      <div className="container">
        <header className={styles.head}>
          <h1 className={styles.title}>Говорят ученики</h1>
          <p className={styles.lead} ref={leadRef}>
            За каждой картой реальный балл и впечатления от подготовки.
            <span className={styles.leadHint}> Наведи, чтобы прочитать.</span>
          </p>
        </header>
      </div>

      <ul
        ref={fanRef}
        className={styles.fan}
        style={
          {
            '--s': fanScale,
            '--pop-scale': popScale,
            ...(popWidth ? { '--pop-w': `${popWidth}px` } : {}),
          } as CSSProperties
        }
      >
        {REVIEWS.map((review, i) => {
          const angle = (i - mid) * FAN_STEP;
          const rad = (angle * Math.PI) / 180;
          const x = Math.round(FAN_RADIUS * Math.sin(rad));
          const y = Math.round(FAN_RADIUS * (1 - Math.cos(rad)));
          const cardStyle = {
            '--x': `${x}px`,
            '--y': `${y}px`,
            '--rot': `${angle}deg`,
          } as CSSProperties;

          // «100» открыта по умолчанию только до первого взаимодействия
          const isIntro = review.score === 100 && !interacted;
          const cardClass = isIntro ? `${styles.card} ${styles.intro}` : styles.card;

          return (
            <li
              key={review.id}
              className={cardClass}
              style={cardStyle}
              tabIndex={0}
              // Карты не кликабельны: гасим фокус-по-клику мышью, чтобы отзыв не
              // «залипал» открытым. Наведение и Tab-фокус (клавиатура) работают.
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={interacted ? undefined : () => setInteracted(true)}
              onFocus={interacted ? undefined : () => setInteracted(true)}
            >
              {/* Лицо карты в покое: балл в углах (как ранг) и геом-эмблема */}
              <div className={styles.face} data-score={review.score} aria-hidden="true">
                <span className={styles.rank}>{review.score}</span>
                <MathArt kind="symmetry" className={styles.emblem} />
                <span className={`${styles.rank} ${styles.rankBottom}`}>{review.score}</span>
              </div>

              {/* Раскрытый отзыв: виден при наведении/фокусе */}
              <div className={styles.full} data-full>
                <div className={styles.scoreRow}>
                  <span className={styles.score}>{review.score}</span>
                  <span className={styles.scoreCap}>балл ЕГЭ</span>
                </div>
                <p className={styles.text}>{review.text}</p>
                <footer className={styles.who}>
                  <span className={styles.name}>{review.name}</span>
                </footer>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
