/**
 * Course domain: editorial CONTENT (local, keyed by id) + helpers that reason
 * about the commercial/access state of an assembled `Course`.
 *
 * The course service owns the commercial fields (price / monthly price / status /
 * close date); the access service owns ownership (grants). This module keeps the
 * editorial content and assembles a full `Course` from content + commercial +
 * (optional) grant — see `assembleCourse`, fetched via `lib/use-courses`.
 */

import type { AccessGrant, CourseCommercial } from './types';

export type CourseStatus = 'open' | 'soon';

/** Geometric dither motif (A–E) rendered on the card — see CourseArt. Stable per
 * course so the same pattern can be reused on the course detail page. */
export type CoursePattern = 'A' | 'B' | 'C' | 'D' | 'E';

/** «Коротко о курсе» / «Как проходит» item — short bold label + human text. */
export interface CourseFact {
  label: string;
  text: string;
}

/**
 * «Что получишь» point: a bold label + a single-paragraph body (`text`). A point
 * may attach a hover/focus «?» popup (`tip`) right after a phrase inside `text`
 * (`tipAfter`) — used for the год-курс «доступ к интенсиву» нюанс. A plain
 * `CourseFact` is assignable here, so DEFAULT_BENEFITS stays valid.
 */
export interface Benefit {
  label: string;
  text: string;
  /** Substring of `text` rendered bold (an uppercase emphasis word, e.g. БЕСПЛАТНЫЙ). */
  strong?: string;
  /** Popup shown after `tipAfter` / `labelTipAfter`. */
  tip?: string;
  /** Substring of `text` after which the «?» is inserted. */
  tipAfter?: string;
  /** Substring of `label` after which the «?» is inserted (tip in the heading). */
  labelTipAfter?: string;
  /** Substring of `label` painted in the accent green (played-up word). */
  labelAccent?: string;
}

/**
 * Editorial content for the course detail page (`/courses/[id]`). This is the
 * per-course layer of the SHARED template: every course renders the same blocks,
 * only this data differs. Placeholder on launch; filled with real data later.
 * The template is robust to variation — `hasVideo: false` hides the video block,
 * and the fact / audience / step lists can be any length.
 */
export interface CourseDetail {
  /** Hero подзаголовок (суть), 1–2 строки. Falls back to `course.desc`.
   * Массив строк рендерится списком (по пункту на предложение), строка — абзацем. */
  lead?: string | string[];
  /** Рисунок в шапке курса: 'hill' — полный холм «с нуля до вершины» (флагман,
   * дефолт); 'summit' — приближённая концентрическая вершина; 'ridge' — гребень
   * вершины из открытых дуг; 'numerals' — крупные номера заданий 24–27;
   * 'specimen' — те же номера как тайп-спесимен с линейкой; 'part2' — гигантская
   * «2» с мелкими номерами 24–27; 'crop' — гигантское «27» с обрезкой краем;
   * 'monogram' — 24–27 наложены веером в типографический знак; 'route' — 24–27 по
   * углам квадрата с направленным маршрутом 24→27; 'nest' — все задания ЕГЭ 1–27 по
   * углам вложенных квадратов, тоннелем к центру (курс второй части);
   * 'fourgrid' — четыре крупных номера 24–27 по углам квадрата, сетка 2×2.
   * См. CourseHero / accents. */
  heroArt?:
    | 'hill'
    | 'summit'
    | 'ridge'
    | 'numerals'
    | 'specimen'
    | 'part2'
    | 'crop'
    | 'monogram'
    | 'route'
    | 'nest'
    | 'fourgrid';
  /** Intro video (преподаватель рассказывает о курсе). `false` → block hidden. */
  hasVideo: boolean;
  /** Подводящий заголовок над видео-кадром. */
  videoTitle: string;
  /** «Коротко о курсе» — важные факты (формат / охват / объём / сроки / оплата). */
  facts: CourseFact[];
  /** «Кому подойдёт» — влитое «Для кого», 1–3 коротких профиля. */
  audience: string[];
  /** «Как проходит обучение» — механика именно этого курса. */
  how: CourseFact[];
  /** «Что получишь» — сильные пункты пользы курса (плейсхолдер, ~6 штук). */
  benefits?: Benefit[];
}

/**
 * Editorial, presentation-only fields of a course. Lives on the frontend, keyed
 * by the same `id` the course service uses. Rendered by the editorial blocks
 * (hero / benefits / catalogue art) that do not need price or access.
 */
export interface CourseContent {
  id: string;
  title: string;
  desc: string;
  /** Which procedural pattern (A–E) decorates this course's card and hero. */
  pattern: CoursePattern;
  /** Detail-page content. Falls back to DEFAULT_DETAIL when omitted. */
  detail?: CourseDetail;
}

/**
 * A fully assembled course: editorial content + commercial fields (from the
 * course service) + ownership (from the access service). Downstream commercial
 * components (card, pricing) take this.
 */
export interface Course extends CourseContent {
  /** Full price in rubles. */
  priceFull: number;
  /** Monthly instalment price in rubles. Отсутствует → у курса только разовая
   * оплата (помесячно есть лишь у флагмана «под ключ»). См. hasInstallment. */
  priceInstallment?: number;
  status: CourseStatus;
  /** Course access close date, "ДД.ММ.ГГГГ". */
  closesAt: string;
  /** Whether the current user ever paid for this course (owns an access grant). */
  owned: boolean;
  /** Access expiry for owned courses, "ДД.ММ.ГГГГ". */
  accessUntil?: string;
}

/** Generic placeholder content used for courses without their own `detail` yet. */
export const DEFAULT_DETAIL: CourseDetail = {
  hasVideo: true,
  videoTitle: 'Посмотри, о чём курс',
  facts: [
    { label: 'Формат', text: 'Онлайн: вебинары и записи, всё на платформе.' },
    { label: 'Что охватывает', text: 'Первая часть, вторая часть и программирование, пробники.' },
    { label: 'Объём', text: 'Все темы ЕГЭ по информатике и практика к ним.' },
    { label: 'Сроки', text: 'Доступ до даты закрытия курса.' },
    { label: 'Оплата', text: 'Помесячно или разом, вручную, без автосписаний.' },
  ],
  audience: [
    'Начинаешь почти с нуля и нужна система.',
    'Знаешь основы, хочешь вытянуть на максимум.',
    'Нужна спокойная подготовка к ЕГЭ без хаоса.',
  ],
  how: [
    { label: 'Занятия', text: 'Вебинары по расписанию, записи остаются у тебя.' },
    { label: 'Практика', text: 'Домашние задания после каждой темы, формата ЕГЭ.' },
    { label: 'Проверка и разбор', text: 'Задания проверяются, ошибки разбираем.' },
    { label: 'Поддержка', text: 'Есть куда задать вопрос: чат с куратором.' },
    { label: 'Ритм', text: 'Регулярный график до самого экзамена.' },
  ],
};

/** Placeholder «Что получишь» points, ШАД-style — used until per-course benefits exist. */
export const DEFAULT_BENEFITS: Benefit[] = [
  {
    label: 'Высокий балл',
    text: 'Доводим до результата: разбираем все типы заданий и практикуем до автоматизма.',
  },
  {
    label: 'Сильная вторая часть',
    text: 'Программирование и сложные задачи перестают быть проблемой.',
  },
  {
    label: 'Личная обратная связь',
    text: 'Куратор проверяет решения и разбирает именно твои ошибки.',
  },
  {
    label: 'Система, а не хаос',
    text: 'Понятный маршрут от темы к теме до самого экзамена.',
  },
  {
    label: 'Всё в одном месте',
    text: 'Вебинары, записи, домашки и пробники на одной платформе.',
  },
  {
    label: 'Навыки надолго',
    text: 'Настоящее понимание информатики, а не зубрёжка перед экзаменом.',
  },
];

/** Editorial content per course (id / title / desc / pattern / detail). Commercial
 * fields and ownership are layered on top from the backend — see assembleCourse. */
export const COURSE_CONTENT: CourseContent[] = [
  {
    id: 'ege-full-2027',
    pattern: 'A',
    title: 'ЕГЭ по информатике под ключ',
    desc: 'Ведём от старта до высокого балла: полная подготовка без пробелов.',
    detail: {
      lead: [
        'Подходит для любого уровня: от тех, кто только начинает, до тех, кто уже многое знает.',
        'Здесь собрана вся программа целиком, больше ничего искать не придётся.',
        'Начать можно в любое время, и чем раньше ты это сделаешь, тем проще будет дойти до нужного результата.',
      ],
      hasVideo: true,
      videoTitle: 'Посмотри, о чём курс',
      facts: [
        { label: 'Формат', text: 'Онлайн: вебинары по расписанию и записи, всё на платформе.' },
        {
          label: 'Что охватывает',
          text: 'Первая часть, вторая часть и программирование, полноформатные пробники, полный фарш.',
        },
        {
          label: 'Объём',
          text: 'Все темы экзамена и практика к ним, ничего не нужно добирать отдельно.',
        },
        { label: 'Сроки', text: 'Доступ до 20.06.2027, вся подготовка в одном месте.' },
        { label: 'Оплата', text: 'Помесячно или разом, вручную, без автосписаний.' },
      ],
      audience: [
        'Начинаешь почти с нуля и нужна выстроенная система.',
        'Хочешь один курс на всё, без жонглирования форматами.',
        'Целишься в высокий балл и готов идти до экзамена.',
      ],
      how: [
        { label: 'Занятия', text: 'Вебинары по расписанию, записи остаются у тебя навсегда.' },
        { label: 'Практика', text: 'Домашние задания формата ЕГЭ после каждой темы.' },
        {
          label: 'Проверка и разбор',
          text: 'Задания проверяются, типичные ошибки разбираем вместе.',
        },
        { label: 'Поддержка', text: 'Есть куда задать вопрос: чат с куратором по курсу.' },
        { label: 'Ритм', text: 'Регулярный график занятий до самого экзамена.' },
      ],
      benefits: [
        {
          label: 'Конкретный план',
          text: 'Каждая тема, это видеоурок и домашка. Всё выстроено по порядку, и ты всегда знаешь, что делать дальше.',
        },
        {
          label: 'Python с нуля',
          text: 'Полный доступ к изучению Python с нуля. Помогает не только новичкам, но и опытным ребятам.',
        },
        {
          label: 'Разбор всех официальных вариантов',
          text: 'Видишь, как решаются актуальные задания твоего года, и понимаешь, что тебя ждёт.',
        },
        {
          label: 'Бесплатный интенсив',
          labelTipAfter: 'интенсив',
          text: 'Мощное повторение перед ЕГЭ, освежаешь всё самое важное на финишной прямой.',
          tip: 'Если платишь разом, доступ к интенсиву открывается сразу. Если помесячно, он появляется после 5 оплаченных месяцев.',
        },
        {
          label: 'Разбор Дальнего Востока',
          text: 'Пока ты собираешься утром, задачи Дальнего Востока разбираются вживую. Файл с решениями растёт на глазах, а через пару часов ты встретишь почти те же задачи на экзамене.',
        },
        {
          label: 'Уверенность в результатах',
          text: 'К концу подготовки ты готов настолько, что идёшь на ЕГЭ без страха и сомнений.',
        },
      ],
    },
  },
  {
    id: 'ege-part2-2027',
    pattern: 'B',
    title: 'Курс по второй части',
    desc: 'Только сложные задания: приёмы, алгоритмы и практика до полного понимания.',
    detail: {
      lead: [
        'Полностью разберёшь вторую часть.',
        'Поймёшь, в каком порядке лучше решать задания.',
        'Проработаешь все основные подтипы.',
        'Научишься видеть нюансы, из-за которых чаще всего теряют балл.',
      ],
      heroArt: 'fourgrid',
      hasVideo: true,
      videoTitle: 'Посмотри, о чём курс',
      facts: [
        { label: 'Формат', text: 'Онлайн: вебинары по расписанию и записи, всё на платформе.' },
        {
          label: 'Что охватывает',
          text: 'Вторая часть ЕГЭ и программирование: разбор по каждому номеру.',
        },
        { label: 'Объём', text: 'Приёмы решения и много практики на сложные задания.' },
        { label: 'Сроки', text: 'Доступ до 20.06.2027.' },
        { label: 'Оплата', text: 'Разовая, вручную, без автосписаний.' },
      ],
      audience: [
        'Первую часть уже закрываешь, нужна вторая.',
        'Теряешь баллы именно на программировании.',
        'Хочешь точечно добить сложные задания.',
      ],
      how: [
        {
          label: 'Занятия',
          text: 'Вебинары с разбором задач второй части, записи остаются у тебя.',
        },
        { label: 'Практика', text: 'Задачи на каждый номер второй части после разбора.' },
        {
          label: 'Проверка и разбор',
          text: 'Решения проверяются, разбираем где и почему теряются баллы.',
        },
        { label: 'Поддержка', text: 'Чат с куратором по сложным задачам.' },
        { label: 'Ритм', text: 'Регулярная практика до экзамена.' },
      ],
      benefits: [
        {
          label: 'Система по каждому номеру',
          text: 'Разберёшь каждый номер второй части от лёгких подтипов до самых сложных: поймёшь, как устроены задачи и как к ним подходить.',
        },
        {
          label: 'ДЗ для закрепления',
          text: 'После каждого блока будешь решать домашки, собранные из самых свежих задач, которые встречались в официальных источниках.',
        },
        {
          label: 'Навык находить ловушки',
          text: 'Научишься замечать ограничения, крайние случаи и скрытые нюансы в условиях, из-за которых чаще всего теряют баллы.',
        },
        {
          label: 'Алгоритмическое мышление',
          text: 'Научишься не шаблонить, а самостоятельно придумывать решение с нуля: разбивать задачу на шаги, видеть зависимости и доводить идею до работающего кода.',
        },
      ],
    },
  },
  {
    id: 'ege-intensive-2027',
    pattern: 'C',
    title: 'Интенсив перед экзаменом',
    desc: 'Освежаем знания перед экзаменом и приводим их в боевую готовность.',
    detail: {
      lead: [
        'Мощный рывок на финише, после которого каждая задача на экзамене станет знакомой территорией.',
      ],
      hasVideo: true,
      videoTitle: 'Посмотри, о чём курс',
      facts: [
        { label: 'Формат', text: 'Онлайн: вебинары по расписанию и записи, всё на платформе.' },
        {
          label: 'Что охватывает',
          text: 'Повторение ключевых тем первой и второй части плюс пробники.',
        },
        { label: 'Объём', text: 'Несколько недель плотной отработки формата перед ЕГЭ.' },
        { label: 'Сроки', text: 'Доступ до 20.06.2027.' },
        { label: 'Оплата', text: 'Разовая, вручную, без автосписаний.' },
      ],
      audience: [
        'База уже есть, нужно собрать всё перед экзаменом.',
        'Хочешь потренировать формат и тайминг.',
        'Нужен короткий рывок без полного курса.',
      ],
      how: [
        {
          label: 'Занятия',
          text: 'Вебинары-повторения по ключевым темам, записи остаются у тебя.',
        },
        { label: 'Практика', text: 'Пробники и задачи формата ЕГЭ на скорость.' },
        { label: 'Проверка и разбор', text: 'Разбор пробников и типичных ошибок.' },
        { label: 'Поддержка', text: 'Чат с куратором на время интенсива.' },
        { label: 'Ритм', text: 'Плотный график на финальные недели.' },
      ],
      benefits: [
        {
          label: 'Главное по каждому номеру',
          text: 'Соберём ключевые идеи: что помнить, как подступаться к заданию и на что обратить внимание.',
        },
        {
          label: 'Домашние задания для закрепления',
          text: 'Домашки помогут не просто вспомнить темы, а закрепить их на задачах и закрыть оставшиеся пробелы.',
        },
        {
          label: 'Отсутствие обидных ошибок',
          text: 'Пройдёмся по уязвимым местам: ловушки в условиях, забытые детали и неверные ходы решения.',
        },
        {
          label: 'Ясность перед экзаменом',
          text: 'К экзамену материал уложится в голове: легко и уверенно забираешь свои баллы.',
        },
      ],
    },
  },
];

/** Разобрать ISO «YYYY-MM-DD» в «ДД.ММ.ГГГГ» (формат, который показывает UI). */
export function isoToRu(iso: string): string {
  const [year, month, day] = iso.split('-');
  return `${day}.${month}.${year}`;
}

/** Собрать полный `Course` из редакционного контента, коммерции и (опц.) гранта. */
export function assembleCourse(
  content: CourseContent,
  commercial: CourseCommercial,
  grant?: AccessGrant,
): Course {
  return {
    ...content,
    priceFull: commercial.price_full,
    priceInstallment: commercial.price_installment ?? undefined,
    status: commercial.status,
    closesAt: isoToRu(commercial.closes_at),
    owned: grant !== undefined,
    accessUntil: grant ? isoToRu(grant.access_until) : undefined,
  };
}

/** Resolve editorial content by id (template entry point for `/courses/[id]`). */
export function getCourseContent(id: string): CourseContent | undefined {
  return COURSE_CONTENT.find((course) => course.id === id);
}

/** Detail-page content for a course, with the shared placeholder as fallback. */
export function getCourseDetail(content: CourseContent): CourseDetail {
  return content.detail ?? DEFAULT_DETAIL;
}

/**
 * Доступ текущего пользователя к курсу: 'none' — не купил; 'active' — доступ
 * открыт; 'expired' — платил, но доступ закончился. Владение и срок берутся из
 * реального гранта, вшитого в `Course` (см. assembleCourse): owned + accessUntil.
 */
export type AccessState = 'none' | 'active' | 'expired';

export function accessState(course: Course): AccessState {
  if (!course.owned) return 'none';
  if (course.accessUntil === undefined) return 'active';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return parseRuDate(course.accessUntil) >= today ? 'active' : 'expired';
}

/**
 * Состояние карточки каталога (спека «Каталог курсов — описание», канон 02.07.2026).
 * Карточка выглядит одинаково в «Мои» и во «Все»:
 * - 'buy'     — цена; «Подробнее» (зел.) + «Купить» (контур);
 * - 'soon'    — то же, но «Купить» неактивна;
 * - 'active'  — «Доступен до ДД.ММ.ГГГГ»; «Перейти» (зел.) + «Подробнее» (контур); без цены;
 * - 'expired' — «Доступ истёк»; цена; «Подробнее» (зел.) + «Купить» (контур).
 */
export type CardState = 'buy' | 'soon' | 'active' | 'expired';

export function cardState(course: Course, access: AccessState): CardState {
  if (access !== 'none') return access;
  return course.status === 'soon' ? 'soon' : 'buy';
}

/**
 * Жизненный цикл курса и доступа (канон-спека, зафиксировано 05.07.2026):
 *
 * - `closesAt` — дата закрытия курса. В этот день курс исчезает с платформы
 *   ПОЛНОСТЬЮ и для всех: пропадает и из каталога, и из профиля. Реализовано этим
 *   фильтром `isClosed` (его применяют и /courses, и профиль «Оплата и доступ»).
 *   Касается всех курсов, включая «под ключ».
 * - Разовые курсы (все, кроме «под ключ»: интенсив, вторая часть): разовая оплата
 *   даёт доступ до `closesAt`. Отдельного «доступ истёк, но курс ещё виден» у них
 *   НЕТ — доступ кончается ровно в день закрытия, тогда же курс исчезает. То есть
 *   разовый курс либо активен, либо его уже нет.
 * - «Под ключ» (помесячный, hasInstallment): доступ продлевают помесячно до
 *   `closesAt`. Если перестал платить — доступ истекает РАНЬШЕ `closesAt`, но сам
 *   курс остаётся виден (в профиле и в каталоге с кнопкой «Продлить») вплоть до
 *   `closesAt`; в день закрытия исчезает, как и все. «Продлить» пропадает, когда
 *   продлевать некуда (`accessUntil == closesAt`, доступ уже до последнего дня — в
 *   т.ч. если оплачено разом): тогда курс ведёт себя как разовый, просто «Активен».
 * - История покупок хранит все прошлые оплаты и ПОСЛЕ закрытия курса (это журнал
 *   чеков, не список доступов) — из неё курсы не исчезают.
 */
export function isClosed(course: Course, now: Date = new Date()): boolean {
  const [day, month, year] = course.closesAt.split('.').map(Number);
  return now > new Date(year, month - 1, day, 23, 59, 59, 999);
}

/** Разобрать «ДД.ММ.ГГГГ» в Date (локальная полночь). */
function parseRuDate(value: string): Date {
  const [day, month, year] = value.split('.').map(Number);
  return new Date(year, month - 1, day);
}

/**
 * Можно ли продлить доступ (кнопка «Продлить»). Продление есть ТОЛЬКО у помесячного
 * курса (флагман «под ключ») и только пока оплачено НЕ до последнего дня курса
 * (accessUntil раньше closesAt — значит платили помесячно, есть ещё месяцы).
 * Работает и при активном, и при истёкшем доступе: возобновить помесячную оплату
 * можно в обоих случаях. Оплата разом (доступ сразу до даты закрытия) → false.
 */
export function canRenew(course: Course): boolean {
  if (!hasInstallment(course)) return false;
  if (course.accessUntil === undefined) return false;
  return parseRuDate(course.accessUntil) < parseRuDate(course.closesAt);
}

/**
 * Пропал ли курс у пользователя. Разовый курс с истёкшим доступом фактически
 * закрылся (доступ разовой оплаты живёт ровно до даты закрытия): его больше НЕТ
 * ни в каталоге, ни в профиле. «Под ключ» (помесячный) с истёкшим доступом
 * остаётся виден (можно «Продлить») до даты закрытия. Закрытие по дате у всех
 * сразу — отдельно через `isClosed`.
 */
export function isGoneForUser(course: Course, access: AccessState): boolean {
  return access === 'expired' && !hasInstallment(course);
}

/**
 * Purchase-zone state — the ONLY thing personalised on the course page (hero /
 * pricing / final CTA switch on it). Expired access folds into 'buy': отдельного
 * «Продлить» нет, возобновление = обычная покупка.
 */
export type BuyState = 'buy' | 'owner' | 'soon';

export function buyState(course: Course, access: AccessState): BuyState {
  if (course.status === 'soon') return 'soon';
  return access === 'active' ? 'owner' : 'buy';
}

/** Format a ruble amount as "50 000 ₽". */
export function formatPrice(amount: number): string {
  return `${amount.toLocaleString('ru-RU')} ₽`;
}

/** Есть ли у курса помесячная оплата (только у флагмана «под ключ»). Единственная
 * точка, по которой блок тарифов / цена решают: две опции или одна разовая. */
export function hasInstallment(course: Course): boolean {
  return course.priceInstallment !== undefined;
}

/** Ценовая строка: "50 000 ₽ / 6 000 ₽" при помесячной, иначе одно число "29 000 ₽". */
export function priceSlash(course: Course): string {
  return hasInstallment(course)
    ? `${formatPrice(course.priceFull)} / ${formatPrice(course.priceInstallment!)}`
    : formatPrice(course.priceFull);
}
