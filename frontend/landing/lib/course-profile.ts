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
};

/** Полный курс («под ключ»): весь контент без изъятий. */
const FULL_PROFILE: CourseProfile = {
  numbers: null,
  python: true,
  targetScore: true,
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
