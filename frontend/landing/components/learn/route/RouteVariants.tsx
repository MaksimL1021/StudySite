'use client';

import Link from 'next/link';
import { Fragment, useEffect, useRef, useState, type CSSProperties } from 'react';

import {
  routeTiers,
  scoreCaption,
  tierCount,
  allBlocks,
  planProfile,
  pySubblocks,
  pyCourseId,
  type RouteBlock,
} from '@/lib/plan-data';
import { useRealPlan } from '@/lib/plan-real';
import { infoBlockBySlug, infoHref, type InfoBlock } from '@/lib/info-blocks';
import { getCard } from '@/lib/numbers-data';
import type { WorkLabel } from '@/lib/number-content';
import { workTrail } from '@/lib/work-path';
import { usePythonProgress } from '@/lib/use-python-progress';
import { pythonHref } from '@/lib/python-course';

import styles from './RouteVariants.module.css';

/**
 * Маршрут: блоки-номера в финальном порядке, сгруппированы в тиры целевого балла.
 * Слева колонка кружков (порядковый номер), соединённых ОДНОЙ сплошной линией через
 * весь маршрут, в том числе через разделители баллов. На карточке работы в два
 * столбика (классные/домашние), каждая КР/ДЗ отдельной строкой с галочкой справа.
 * «Номер пройден» вычисляется (все КР и ДЗ отмечены) → кружок заливается зелёным.
 *
 * Навигация: и шапка блока, и текст конкретной КР/ДЗ ведут сразу в работу через
 * диплинк `?face=&block=` на странице номера (см. numbers/[num]/page.tsx) — шапка
 * открывает первую не пройденную (КР приоритетнее ДЗ), текст строки — именно ту
 * работу, что в ней написана. На таблицу номера (выбор грани) шапка ведёт только
 * если у номера ещё нет ни одного реального блока. Галочка справа остаётся
 * отдельным тумблером «пройдено» и по ссылкам не переходит.
 */

/** Ссылка на таблицу номера (выбор грани). */
function numberHref(courseId: string, blockId: string): string {
  return `/learn/${courseId}/numbers/${blockId}`;
}

/** Диплинк на конкретную работу грани: блок = реальный слаг папки-грани из выгрузки
 * (страница номера открывает блок по этому id). */
function workHref(courseId: string, number: string, face: 'kr' | 'dz', slug: string): string {
  return `${numberHref(courseId, number)}?face=${face}&block=${encodeURIComponent(slug)}`;
}

/** Первая не пройденная работа блока (КР приоритетнее ДЗ, порядок как в колонках),
 *  иначе первая существующая. `null` — у номера ещё нет ни одного реального блока
 *  (например, пока не наполнен контентом) — тогда шапка ведёт на таблицу номера. */
function firstOpenWork(
  krSlugs: string[],
  dzSlugs: string[],
  isDone: (slug: string) => boolean,
): { face: 'kr' | 'dz'; slug: string } | null {
  for (const slug of krSlugs) if (!isDone(slug)) return { face: 'kr', slug };
  for (const slug of dzSlugs) if (!isDone(slug)) return { face: 'dz', slug };
  if (krSlugs[0]) return { face: 'kr', slug: krSlugs[0] };
  if (dzSlugs[0]) return { face: 'dz', slug: dzSlugs[0] };
  return null;
}

type BlockProps = {
  courseId: string;
  done: Set<string>;
  onToggle: (id: string) => void;
};

/** Цвет рубежа по сложности (под палитру сайта): серый → синий → жёлтый →
 * зелёный → оранжевый → бордовый. Цветом красится и текст рубежа, поэтому жёлтый
 * взят затемнённым (охра): чистый жёлтый на белом не читается. */
const TIER_COLOR: Record<string, string> = {
  '40': '#666666', // = --muted
  '64': '#2a5a8a',
  '78': '#8a6a00',
  '85': '#276a45',
  '93': '#9c561f',
  '100': '#7a2230',
};

/** Пояснение в карточке номера без работ: почему их пока нет. */
const PENDING_NOTE: Record<string, string> = {
  default:
    'Номер новый, и пока не до конца понятно, каким он будет на экзамене и что именно нужно изучать. Классные и домашние работы появятся, как только это прояснится.',
  '27': 'Номер слегка изменили, и пока непонятно, к чему именно готовиться. Классные и домашние работы появятся, как только это прояснится.',
};

export function RouteVariants({ courseId, done, onToggle }: BlockProps) {
  // Маршрут своего курса: состав номеров, Python и шкала баллов у курсов разные.
  const profile = planProfile(courseId);
  const tiers = routeTiers(profile);
  // КР/ДЗ и «номер пройден» — по реальным блокам номера (works), а не по мок-счётчикам.
  const real = useRealPlan(courseId);
  const doneCount = allBlocks(profile).reduce((a, x) => a + (real.numberDone(x.id) ? 1 : 0), 0);
  // Python-шаги маршрута читают/пишут namespace `python` напрямую (тот же контекст,
  // без лишнего запроса) — общая галочка со страницей «Python», а не свой неймспейс.
  const { done: pyDone, toggle: pyToggle } = usePythonProgress(courseId);

  // Единый спайн: линия от центра первого кружка до центра последнего, поверх/под
  // всеми тирами (значит проходит и через разделители). Считаем позиции замером,
  // чтобы линия была непрерывной при любой высоте карточек.
  const routeRef = useRef<HTMLDivElement>(null);
  const [spine, setSpine] = useState<{ top: number; height: number } | null>(null);

  useEffect(() => {
    const routeEl = routeRef.current;
    if (!routeEl) return;
    const measure = () => {
      const nodes = routeEl.querySelectorAll<HTMLElement>('[data-node]');
      if (nodes.length < 2) {
        setSpine(null);
        return;
      }
      const base = routeEl.getBoundingClientRect().top;
      const first = nodes[0].getBoundingClientRect();
      const last = nodes[nodes.length - 1].getBoundingClientRect();
      const top = first.top - base + first.height / 2;
      const bottom = last.top - base + last.height / 2;
      setSpine({ top, height: Math.max(0, bottom - top) });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(routeEl);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  let seq = 0;
  // Python замыкающего номера тира, перенесённый в начало следующего тира (см. ниже).
  type PyStep = { seq: number; name: string; id: string };
  let carry: PyStep[] = [];
  const pyCards = (steps: PyStep[]) =>
    steps.map((s) => (
      <PyStepCard
        key={s.id}
        seq={s.seq}
        courseId={courseId}
        name={s.name}
        id={s.id}
        checked={pyDone.has(s.id)}
        onToggle={pyToggle}
      />
    ));

  return (
    <div className={styles.route} ref={routeRef}>
      {spine ? (
        <span
          className={styles.spine}
          style={{ top: spine.top, height: spine.height }}
          aria-hidden="true"
        />
      ) : null}
      {/* Вводные блоки в начале маршрута: полноценные шаги (номер + галочка) со своей
          страницей. Заголовки берём из info-blocks, а не пишем здесь. Набор зависит от
          курса (см. CourseProfile.intro): у второй части это только «Ознакомление с
          платформой», без установки ПО. */}
      {profile.intro.map((slug) => (
        <InfoCard
          key={slug}
          seq={(seq += 1)}
          courseId={courseId}
          block={infoBlockBySlug(slug)}
          done={done}
          onToggle={onToggle}
        />
      ))}
      {tiers.map((t) => {
        const reached = t.score !== null && doneCount >= tierCount(profile, t.score);
        // Python замыкающего номера переносится ЗА рубеж, в начало следующего тира:
        // баллы дают сами номера, и, пройдя их, ученик уже набрал этот балл, без
        // Python. Иначе рубеж стоял бы после цепочки Python-шагов, будто без них
        // баллов нет.
        const lead = carry;
        carry = [];
        return (
          <div
            key={t.score ?? 'route'}
            className={styles.tier}
            style={
              t.score === null
                ? undefined
                : ({ '--tier-color': TIER_COLOR[t.score] } as React.CSSProperties)
            }
          >
            {pyCards(lead)}
            {t.blocks.map((block, bi) => {
              seq += 1;
              const blockSeq = seq;
              // Python-подблоки этого номера — отдельные шаги маршрута сразу ПОСЛЕ него
              // (свой кружок на общей линии, как «Ознакомление»/«Установка ПО»), а не
              // строки внутри карточки. Каждый занимает свой порядковый номер.
              const pySteps = (profile.python ? pySubblocks(block.id) : []).map((name, i) => {
                seq += 1;
                return { seq, name, id: pyCourseId(block.id, i) };
              });
              if (t.score !== null && bi === t.blocks.length - 1) {
                carry = pySteps;
                return (
                  <Row
                    key={block.id}
                    seq={blockSeq}
                    courseId={courseId}
                    block={block}
                    real={real}
                  />
                );
              }
              return (
                <Fragment key={block.id}>
                  <Row seq={blockSeq} courseId={courseId} block={block} real={real} />
                  {pyCards(pySteps)}
                </Fragment>
              );
            })}
            {/* Метка балла идёт ПОСЛЕ блоков тира: рубеж «выполнив эти номера, ты
                набрал столько баллов». В начале маршрута метки нет, весь маршрут
                заканчивается рубежом «Набрано 100 баллов». У курса без шкалы баллов
                (вторая часть) рубежей нет вовсе. */}
            {t.score !== null ? (
              <div className={`${styles.tierHead}${reached ? ` ${styles.tierHeadOn}` : ''}`}>
                <span className={styles.hair} aria-hidden="true" />
                <span className={styles.tierText}>
                  {scoreCaption(t.score)}
                  {reached ? <span className="sr-only"> (достигнуто)</span> : null}
                </span>
                <span className={styles.hair} aria-hidden="true" />
              </div>
            ) : null}
          </div>
        );
      })}
      {/* Python за последним рубежом (если у замыкающего номера он есть). */}
      {pyCards(carry)}
      {/* Прощальный блок после последнего рубежа: финальный шаг маршрута. */}
      <InfoCard
        seq={(seq += 1)}
        courseId={courseId}
        block={infoBlockBySlug('farewell')}
        done={done}
        onToggle={onToggle}
      />
    </div>
  );
}

/** Строка-блок: кружок с порядковым номером + карточка с работами в два столбика.
 *  Работы (КР/ДЗ) — реальные блоки номера из скелета; галочка пишется в `works`. */
function Row({
  seq,
  courseId,
  block,
  real,
}: {
  seq: number;
  courseId: string;
  block: RouteBlock;
  real: ReturnType<typeof useRealPlan>;
}) {
  const card = getCard(block.id);
  const label = card?.label ?? `№${block.id}`;
  const topic = card?.topic ?? '';
  const blockDone = real.numberDone(block.id);
  const krSlugs = real.blocksOf(block.id, 'kr');
  const dzSlugs = real.blocksOf(block.id, 'dz');
  const isSlugDone = (slug: string) => real.blockDone(block.id, slug);
  const rows = Math.max(krSlugs.length, dzSlugs.length, 1);
  // Пока скелет курса не загружен, krSlugs/dzSlugs пустые НЕ потому, что у номера
  // действительно нет блоков, а потому, что ответ ещё не пришёл — если в этот момент
  // отдать ссылку на таблицу номера, клик успевает уйти по ней до того, как посчитается
  // настоящий адрес (см. course-skeleton.ts). Поэтому пока !real.ready шапка не ссылка
  // вовсе, а обычный блок: не вести никуда лучше, чем вести не туда.
  const nextWork = real.ready ? firstOpenWork(krSlugs, dzSlugs, isSlugDone) : null;
  const headerHref = nextWork
    ? workHref(courseId, block.id, nextWork.face, nextWork.slug)
    : numberHref(courseId, block.id);

  return (
    <div className={styles.rowWrap}>
      <span
        className={`${styles.node}${blockDone ? ` ${styles.nodeDone}` : ''}`}
        data-node
        aria-hidden="true"
      >
        {seq}
      </span>
      <div className={`${styles.card}${blockDone ? ` ${styles.cardDone}` : ''}`}>
        {/* Шапка блока ведёт сразу в первую не пройденную работу (КР/ДЗ) — на
            таблицу номера попадаем только если у него ещё нет ни одного блока. */}
        {real.ready ? (
          <Link
            href={headerHref}
            className={styles.cardTop}
            aria-label={`Открыть номер ${label}${topic ? `: ${topic}` : ''}`}
          >
            <span className={styles.cardN}>{label}</span>
            {topic ? <span className={styles.topic}>{topic}</span> : null}
          </Link>
        ) : (
          <div className={styles.cardTop} aria-hidden="true">
            <span className={styles.cardN}>{label}</span>
            {topic ? <span className={styles.topic}>{topic}</span> : null}
          </div>
        )}
        {/* Номер без единой работы (сейчас №23 и №27): объясняем, почему пусто, а не
            рисуем пустые столбики. Пока скелет не загрузился, пустота ещё ничего не
            значит, поэтому плашка только при real.ready. */}
        {real.ready && krSlugs.length === 0 && dzSlugs.length === 0 ? (
          <div className={styles.pending}>
            <p className={styles.pendingText}>{PENDING_NOTE[block.id] ?? PENDING_NOTE.default}</p>
          </div>
        ) : (
          <div className={styles.cols} style={{ '--rows': rows } as CSSProperties}>
            <div className={styles.col}>
              {real.worksOf(block.id, 'kr').map((work) => (
                <WorkRow
                  key={work.id}
                  face="kr"
                  courseId={courseId}
                  number={block.id}
                  work={work}
                  checked={real.blockDone(block.id, work.id)}
                  onToggle={real.works.toggle}
                />
              ))}
            </div>
            <div className={styles.col}>
              {real.worksOf(block.id, 'dz').map((work) => (
                <WorkRow
                  key={work.id}
                  face="dz"
                  courseId={courseId}
                  number={block.id}
                  work={work}
                  checked={real.blockDone(block.id, work.id)}
                  onToggle={real.works.toggle}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/** Строка одной работы: текст-ссылка слева (на конкретную КР/ДЗ по реальному блоку),
 * галочка-тумблер «пройдено» справа (namespace `works`, ключ `<номер>:<слаг>`).
 * Подпись та же, что под плеером на странице работы (`workTrail`): «Классная
 * работа / Аналитические задачи», а у единственной в грани просто «Домашнее
 * задание». Номер и тема уже стоят в шапке карточки, поэтому в подписи их нет. */
function WorkRow({
  face,
  courseId,
  number,
  work,
  checked,
  onToggle,
}: {
  face: 'kr' | 'dz';
  courseId: string;
  number: string;
  work: WorkLabel;
  checked: boolean;
  onToggle: (id: string) => void;
}) {
  const slug = work.id;
  const text = workTrail(number, face, work);
  const id = `${number}:${slug}`;
  return (
    <div className={`${styles.work}${checked ? ` ${styles.workOn}` : ''}`}>
      <Link href={workHref(courseId, number, face, slug)} className={styles.workText}>
        <span className={styles.workType}>{text}</span>
      </Link>
      <label className={styles.toggle}>
        <input
          type="checkbox"
          checked={checked}
          onChange={() => onToggle(id)}
          aria-label={
            checked ? `${text}: снять отметку «пройдено»` : `${text}: отметить «пройдено»`
          }
        />
        <span className={styles.box} aria-hidden="true">
          <svg className={styles.check} viewBox="0 0 24 24" fill="none">
            <path
              className={styles.checkPath}
              pathLength={1}
              d="M6 12.5 L10 16.5 L18 7.5"
              stroke="#fff"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      </label>
    </div>
  );
}

/** Шаг маршрута «Python-подблок»: отдельный полноширинный блок (как инфо-блоки), а не
 * строка внутри карточки номера. Кружок порядкового номера слева на общей линии,
 * «Python» + название подблока, галочка «пройдено» справа. Перехода по клику пока нет
 * (страниц подблоков ещё нет); галочка — тот же namespace `python`, что и на странице
 * «Python» (`pyCourseId`), отметка здесь сразу видна там и наоборот, и идёт в
 * готовность и объём «Плана» наравне с КР/ДЗ. */
function PyStepCard({
  seq,
  courseId,
  name,
  id,
  checked,
  onToggle,
}: {
  seq: number;
  courseId: string;
  name: string;
  id: string;
  checked: boolean;
  onToggle: (id: string) => void;
}) {
  return (
    <div className={styles.rowWrap}>
      <span
        className={`${styles.node}${checked ? ` ${styles.nodeDone}` : ''}`}
        data-node
        aria-hidden="true"
      >
        {seq}
      </span>
      <div className={`${styles.infoCard} ${styles.pyCard}${checked ? ` ${styles.cardDone}` : ''}`}>
        {/* Название ведёт на эту тему раздела «Python», галочка остаётся отдельным
            тумблером и по ссылке не переходит (как у инфо-блоков). */}
        <Link href={pythonHref(courseId, id)} className={styles.pyText}>
          <span className={styles.pyKind}>Python</span>
          <span className={styles.pyName}>{name}</span>
        </Link>
        <label className={styles.toggle}>
          <input
            type="checkbox"
            checked={checked}
            onChange={() => onToggle(id)}
            aria-label={
              checked
                ? `Python ${name}: снять отметку «пройдено»`
                : `Python ${name}: отметить «пройдено»`
            }
          />
          <span className={`${styles.box} ${checked ? styles.boxOn : ''}`} aria-hidden="true">
            <svg className={styles.check} viewBox="0 0 24 24" fill="none">
              <path
                className={styles.checkPath}
                pathLength={1}
                d="M6 12.5 L10 16.5 L18 7.5"
                stroke="#fff"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        </label>
      </div>
    </div>
  );
}

/** Информационный блок маршрута (приветствие, установка ПО, прощание). Полноценный
 * шаг маршрута: кружок порядкового номера слева на общей линии, заголовок и галочка
 * «пройдено» справа (как у работ). Заголовок ведёт на страницу блока, галочка
 * остаётся отдельным тумблером и по ссылке не переходит. */
function InfoCard({
  seq,
  courseId,
  block,
  done,
  onToggle,
}: {
  seq: number;
  courseId: string;
  block: InfoBlock | undefined;
  done: Set<string>;
  onToggle: (id: string) => void;
}) {
  if (!block) return null;
  const { id, title } = block;
  const checked = done.has(id);
  return (
    <div className={styles.rowWrap}>
      <span
        className={`${styles.node}${checked ? ` ${styles.nodeDone}` : ''}`}
        data-node
        aria-hidden="true"
      >
        {seq}
      </span>
      <div className={`${styles.infoCard}${checked ? ` ${styles.cardDone}` : ''}`}>
        <Link href={infoHref(courseId, block.slug)} className={styles.infoTitle}>
          {title}
        </Link>
        <label className={styles.toggle}>
          <input
            type="checkbox"
            checked={checked}
            onChange={() => onToggle(id)}
            aria-label={
              checked ? `${title}: снять отметку «пройдено»` : `${title}: отметить «пройдено»`
            }
          />
          <span className={`${styles.box} ${checked ? styles.boxOn : ''}`} aria-hidden="true">
            <svg className={styles.check} viewBox="0 0 24 24" fill="none">
              <path
                className={styles.checkPath}
                pathLength={1}
                d="M6 12.5 L10 16.5 L18 7.5"
                stroke="#fff"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        </label>
      </div>
    </div>
  );
}
