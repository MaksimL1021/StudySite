/**
 * Состав внутренности курса: что именно видит ученик внутри `/learn/<курс>`.
 *
 * Площадка ведёт один курс, «под ключ», и его идентификатор отсюда же берут
 * корень сайта и форма входа: каталога, из которого его можно было бы выбрать,
 * здесь нет.
 *
 * Модуль намеренно ни от чего не зависит: его импортируют и серверные страницы, и
 * клиентские экраны, и `plan-data`/`numbers-data`.
 */

/** Единственный курс площадки. Тот же id стоит в COURSE_ID сервиса content. */
export const COURSE_ID = 'ege-full-2027';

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

export function courseProfile(_courseId: string): CourseProfile {
  return FULL_PROFILE;
}

/** Входит ли номер в курс. У курса «под ключ» это весь кодификатор, но проверка
 * остаётся: на ней держатся сетка «Номеров» и прямые ссылки. */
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
