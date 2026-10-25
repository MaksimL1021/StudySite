'use client';

import Image from 'next/image';
import { useState, type CSSProperties, type ReactNode } from 'react';

import { ABOUT } from './aboutData';
import styles from './AboutDial.module.css';

/* Геометрия «условного полукруга»: хаб слева, спицы веером вправо к заголовкам
   на дуге. Один источник углов и радиусов и для SVG-проводов, и для HTML-меток
   (проценты контейнера; под preserveAspectRatio="none" совпадают попиксельно). */
const HUB = { x: 44, y: 50 };
const RX = 42;
const RY = 41;
const ANGLES = [58, 29, 0, -29, -58]; // сверху вниз
const point = (deg: number) => {
  const r = (deg * Math.PI) / 180;
  return { x: HUB.x + RX * Math.cos(r), y: HUB.y - RY * Math.sin(r) };
};
const POINTS = ANGLES.map(point);

interface Topic {
  key: string;
  label: string;
  title: string;
  text: string;
  viz: ReactNode;
}

/* ----- визуалы тем (в фирменном стиле: 1px-линии, green/graphite, дизер) ----- */

function DbViz() {
  // мини-«таблица данных»: строки-записи, подсвечена выборка
  const widths = [92, 68, 84, 58, 76];
  const on = new Set([1, 3]);
  return (
    <div className={styles.dbWrap}>
      <div className={styles.db} aria-hidden="true">
        <div className={styles.dbRows}>
          {widths.map((w, i) => (
            <span
              key={i}
              className={`${styles.dbRow} ${on.has(i) ? styles.dbRowOn : ''}`}
              style={{ width: `${w}%`, animationDelay: `${0.12 + i * 0.065}s` }}
            />
          ))}
        </div>
        <p className={styles.vizNote}>выборки на реальных данных</p>
      </div>
      <a
        className={styles.credential}
        href="https://cornerstone.ru"
        target="_blank"
        rel="noopener noreferrer"
      >
        <span className={styles.credentialLogoCs} aria-hidden="true" />
        <span className={styles.credentialText}>
          <span className={styles.credentialCap}>Место работы</span>
          <span className={styles.credentialLink}>
            cornerstone.ru
            <span className={styles.awardArrow} aria-hidden="true">
              ↗
            </span>
          </span>
        </span>
      </a>
    </div>
  );
}

function BarsViz() {
  const rows = [
    { label: 'Мои ученики', value: ABOUT.avgStudents, tone: styles.barMine },
    { label: 'По стране', value: ABOUT.avgCountry, tone: styles.barCountry },
  ];
  return (
    <div className={styles.bars}>
      {rows.map((row, i) => (
        <div key={row.label} className={styles.barRow}>
          <span className={styles.barLabel}>{row.label}</span>
          <span className={styles.barTrack}>
            <span
              className={`${styles.barFill} ${row.tone}`}
              style={{ width: `${row.value}%`, animationDelay: `${0.12 + i * 0.13}s` }}
            />
          </span>
          <b className={styles.barVal}>{row.value}</b>
        </div>
      ))}
      <span className={styles.barTick}>мой балл: {ABOUT.myScore}</span>
    </div>
  );
}

function DotsViz() {
  // Дизер-сетка: «ученик за учеником». Несколько блёклых = ещё в пути.
  const dots = Array.from({ length: 18 }, (_, i) => i);
  const faded = new Set([3, 9, 14]);
  return (
    <div className={styles.dotsWrap}>
      <div className={styles.dots} aria-hidden="true">
        {dots.map((i) => (
          <span
            key={i}
            className={`${styles.dot} ${faded.has(i) ? styles.dotFaded : ''}`}
            style={{ animationDelay: `${0.12 + i * 0.015}s` }}
          />
        ))}
      </div>
      <p className={styles.vizNote}>от нуля до баллов, ученик за учеником</p>
    </div>
  );
}

interface Award {
  /** Ранг словами (зелёный акцент): «Топ-1», «В тройке лучших». */
  highlight: string;
  label: string;
  source: string;
  /** Ссылка на источник рейтинга (если есть). */
  href?: string;
}

/** Достижения вуза в независимых рейтингах (для вкладки «Студент НИУ ВШЭ»). */
const HSE_AWARDS: readonly Award[] = [
  {
    highlight: 'Топ-1',
    label: 'в рейтинге вузов России',
    source: 'Forbes Education, 2026',
    href: 'https://www.forbes.ru/education/558183-forbes-opublikoval-rejting-lucsih-universitetov-rossii-2026',
  },
  {
    highlight: 'Топ-1',
    label: 'по мнению работодателей',
    source: 'Forbes Education, 2026',
    href: 'https://www.hse.ru/news/edu/1163207808.html',
  },
  {
    highlight: 'В тройке лучших',
    label: 'по направлению IT',
    source: 'RAEX, 2026',
    href: 'https://ict.moscow/analytics/mfti-mgu-im-m-v-lomonosova-i-niu-vshe-vozglavili-predmetnyi-reiting-vuzov-2026-goda-po-napravleniiu-it/',
  },
];

function AwardsViz({ items }: { items: readonly Award[] }) {
  return (
    <div className={styles.awardsWrap}>
      <ul className={styles.awards}>
        {items.map((a, i) => (
        <li
          key={a.label}
          className={styles.award}
          style={{ animationDelay: `${0.12 + i * 0.13}s` }}
        >
          <span className={styles.awardDot} aria-hidden="true" />
          <span className={styles.awardBody}>
            <span className={styles.awardLabel}>
              <b className={styles.awardHighlight}>{a.highlight}</b> {a.label}
            </span>
            {a.href ? (
              <a
                className={styles.awardSource}
                href={a.href}
                target="_blank"
                rel="noopener noreferrer"
              >
                {a.source}
                <span className={styles.awardArrow} aria-hidden="true">
                  ↗
                </span>
              </a>
            ) : (
              <span className={styles.awardSourceText}>{a.source}</span>
            )}
          </span>
        </li>
        ))}
      </ul>
      <a
        className={styles.credential}
        href="https://www.hse.ru"
        target="_blank"
        rel="noopener noreferrer"
      >
        <img
          className={styles.credentialLogo}
          src="/about/hse_logo.png"
          alt="НИУ ВШЭ"
          width={44}
          height={44}
        />
        <span className={styles.credentialText}>
          <span className={styles.credentialCap}>Официальный сайт вуза</span>
          <span className={styles.credentialLink}>
            hse.ru
            <span className={styles.awardArrow} aria-hidden="true">
              ↗
            </span>
          </span>
        </span>
      </a>
    </div>
  );
}

function TimelineViz() {
  return (
    <div className={styles.timeline} aria-hidden="true">
      <div className={styles.tlBig}>{ABOUT.teachYears} года</div>
      <div className={styles.tlTrack}>
        <span className={styles.tlSolid} />
        <span className={styles.tlDashed} />
        <span className={styles.tlPin} />
        <span className={styles.tlNow}>сейчас</span>
      </div>
    </div>
  );
}

const TOPICS: Topic[] = [
  {
    key: 'hse',
    label: `Студент ${ABOUT.university}`,
    title: `Студент ${ABOUT.university}`,
    text: 'Позиции ВШЭ в ведущих рейтингах:',
    viz: <AwardsViz items={HSE_AWARDS} />,
  },
  {
    key: 'analyst',
    label: 'Действующий разработчик',
    title: 'Действующий разработчик',
    text: 'Работал в кадровом агентстве: SQL, выборки, реальные данные. Информатика для меня не теория, а рабочий инструмент.',
    viz: <DbViz />,
  },
  {
    key: 'results',
    label: 'Средний балл',
    title: 'Средний балл',
    text: `Против ${ABOUT.avgCountry} в среднем по стране. Готовлю так, что сильные повторяют мою сотню.`,
    viz: <BarsViz />,
  },
  {
    key: 'experience',
    label: 'Опыт преподавания',
    title: 'Опыт преподавания',
    text: 'Четыре года готовлю к ЕГЭ по информатике. Видел все типы задач и места, где обычно теряют баллы.',
    viz: <TimelineViz />,
  },
  {
    key: 'repetitor',
    label: 'Стобалльный репетитор',
    title: 'Стобалльный репетитор',
    text: 'Не просто сдал сам. Довожу до результата других: разбираю, объясняю и доучиваю до автоматизма.',
    viz: <DotsViz />,
  },
];

/**
 * Интерактивный «полукруг» страницы «О себе»: слева фотография, справа веер
 * заголовков на дуге. Наведение или фокус на заголовке подсвечивает спицу и
 * выводит в центр текст (выезжает) и визуал темы (график/картинка). Управляется
 * с клавиатуры (Tab по кнопкам, фокус раскрывает панель); на узких экранах веер
 * превращается в список с панелью под ним. Уважает prefers-reduced-motion.
 */
export function AboutDial() {
  // при загрузке выделена первая (верхняя) ветка
  const [active, setActive] = useState(0);
  const topic = TOPICS[active];

  return (
    <section className={styles.section}>
      <div className={`container ${styles.inner}`}>
        <div className={styles.grid}>
          <div className={styles.photoCol}>
            <div className={styles.photoStage}>
              <figure className={styles.frame}>
                <div className={styles.media}>
                  {/* SVG-заглушку оптимизатор Next не пропускает; для будущего .jpg
                      оптимизация включится сама. Замени ABOUT.photo на свой снимок. */}
                  <Image
                    src={ABOUT.photo}
                    alt={`${ABOUT.fullName}, ${ABOUT.role}`}
                    fill
                    sizes="(max-width: 920px) 46vw, 460px"
                    quality={90}
                    priority
                    unoptimized={ABOUT.photo.endsWith('.svg')}
                    className={styles.photo}
                  />
                </div>
                <figcaption className={styles.plate}>
                  <span className={styles.plateName}>{ABOUT.fullName}</span>
                </figcaption>
              </figure>
            </div>
          </div>

          <div className={styles.dialCol}>
            <svg
              className={styles.wires}
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                className={styles.arc}
                d={`M ${POINTS[0].x} ${POINTS[0].y} A ${RX} ${RY} 0 0 1 ${POINTS[4].x} ${POINTS[4].y}`}
                vectorEffect="non-scaling-stroke"
              />
              {POINTS.map((p, i) => (
                <path
                  key={TOPICS[i].key}
                  className={`${styles.spoke} ${i === active ? styles.spokeOn : ''}`}
                  d={`M ${HUB.x} ${HUB.y} L ${p.x} ${p.y}`}
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            </svg>

            <ul className={styles.labels}>
              {TOPICS.map((t, i) => (
                <li
                  key={t.key}
                  className={styles.labelSlot}
                  style={
                    { ['--lx']: `${POINTS[i].x}%`, ['--ly']: `${POINTS[i].y}%` } as CSSProperties
                  }
                >
                  <button
                    type="button"
                    className={`${styles.label} ${i === active ? styles.labelOn : ''}`}
                    aria-pressed={i === active}
                    onMouseEnter={() => setActive(i)}
                    onFocus={() => setActive(i)}
                    onClick={() => setActive(i)}
                  >
                    <span className={styles.labelDot} aria-hidden="true" />
                    {t.label}
                  </button>
                </li>
              ))}
            </ul>

            <div className={styles.stage} aria-live="polite">
              <div className={styles.stageInner} key={topic.key}>
                <h2 className={styles.stageTitle}>{topic.title}</h2>
                {topic.text && (
                  <p className={styles.stageText}>{topic.text}</p>
                )}
                <div className={styles.stageViz}>{topic.viz}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
