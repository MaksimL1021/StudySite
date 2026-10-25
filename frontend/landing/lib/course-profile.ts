/**
 * Состав внутренности курса: что именно видит ученик внутри `/learn/<курс>`.
 *
 * Контент («Номера», «Python», варианты) один на все курсы, а курсы ведут по разным
 * его частям, поэтому состав описывается здесь, а не размазывается по экранам. Один
 * источник правды для шапки курса, сетки «Номеров» и «Плана» (`planProfile` в
 * `plan-data.ts` строит из этого маршрут).
 *
 * Модуль намеренно ни от чего не зависит: его импортируют и серверные страницы, и
 * клиентские экраны, и `plan-data`/`numbers-data`.
 */

/** Курс «Курс по второй части» (`lib/courses.ts`). */
export const PART2_COURSE_ID = 'ege-part2-2027';

/** Номера второй части ЕГЭ: этот курс ведёт только по ним. */
const PART2_NUMBERS = ['24', '25', '26', '27'];

export type CourseProfile = {
  /** id карточек «Номеров» этого курса; `null` — весь кодификатор (все 25 карточек). */
  numbers: string[] | null;
  /** Вплетён ли курс «Python с нуля»: раздел в шапке, шаги в маршруте, строка в объёме. */
  python: boolean;
  /** Режется ли маршрут шкалой баллов: ось «Выбери свой балл» и рубежи «Набрано N баллов».
   * Шкала описывает результат за ВЕСЬ экзамен, поэтому имеет смысл только там, где курс
   * покрывает его целиком. */
  targetScore: boolean;
  /** Вводные шаги в начале маршрута: slug'и блоков из `lib/info-blocks` в порядке
   * прохождения. Набор у курсов разный (второй части не нужна установка ПО: к номерам
   * 24–27 приходят с уже настроенным окружением). Финальный блок сюда не входит: он
   * есть у всех курсов. */
  intro: string[];
};

/** Полный курс («под ключ»): весь контент без изъятий. */
const FULL_PROFILE: CourseProfile = {
  numbers: null,
  python: true,
  targetScore: true,
  intro: ['welcome', 'software'],
};

const PART2_PROFILE: CourseProfile = {
  numbers: PART2_NUMBERS,
  python: false,
  targetScore: false,
  intro: ['welcome'],
};

export function courseProfile(courseId: string): CourseProfile {
  return courseId === PART2_COURSE_ID ? PART2_PROFILE : FULL_PROFILE;
}

/** Входит ли номер в курс. Номера вне курса не показываем в сетке и не открываем по
 * прямой ссылке. */
export function courseHasNumber(courseId: string, cardId: string): boolean {
  const { numbers } = courseProfile(courseId);
  return numbers === null || numbers.includes(cardId);
}

/** Финальный блок маршрута: есть у всех курсов, в `intro` не входит. */
const FAREWELL_SLUG = 'farewell';

/** Входит ли информационный блок в маршрут курса. Блок вне маршрута (например
 * «Установка ПО» во второй части) по прямой ссылке тоже не открывается. */
export function courseHasInfoBlock(courseId: string, slug: string): boolean {
  return slug === FAREWELL_SLUG || courseProfile(courseId).intro.includes(slug);
}
