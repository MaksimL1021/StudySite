/**
 * Информационные блоки маршрута «Плана»: приветствие, установка ПО и прощание.
 * Это полноценные шаги маршрута со своей страницей `/learn/<курс>/info/<slug>`,
 * устроенной как разбор работы: видео с обложкой, панель таймкодов и отметка
 * «пройдено».
 *
 * Единственный источник правды и для карточек в маршруте (`RouteVariants`), и для
 * самих страниц: заголовки раньше были вписаны в разметку маршрута и разъезжались
 * бы с содержимым страниц.
 *
 * Содержимое (таймкоды) — плейсхолдер, как и разбор работ: настоящие приедут
 * вместе с видео. Отметка `id` живёт в том же множестве, что и галочки маршрута
 * (`usePlanDone`), поэтому отметка со страницы видна на «Плане» и наоборот.
 */

export type InfoTimecode = { tc: string; label: string };

export type InfoBlock = {
  /** id отметки «пройдено» — тот же, что стоит в маршруте. */
  id: string;
  /** Сегмент URL: /learn/<курс>/info/<slug>. */
  slug: string;
  title: string;
  /** Подпись под заголовком (место типа работы): на обложке и второй строкой в
   * полосе под плеером. На обложке, набранной крупными буквами (`display`), её нет,
   * но под плеером она всё равно нужна: без неё полоса ниже, чем у работы. */
  lead: string;
  /** Крупная надпись на обложке, по строке на элемент. Если задана, обложка
   * набирается ею вместо пары «заголовок + подпись»: так сделан финал курса. */
  display?: string[];
  /** Ключ фигуры в INFO_ART_SHAPES. */
  art: string;
  /** Подпись отметки: утверждение, которое ученик подтверждает галочкой. */
  doneLabel: string;
  timecodes: InfoTimecode[];
};

export const INFO_BLOCKS: InfoBlock[] = [
  {
    id: 'info:welcome',
    slug: 'welcome',
    title: 'Ознакомление с платформой',
    lead: 'Вводный блок',
    art: 'compass',
    doneLabel: 'Блок пройден',
    timecodes: [
      { tc: '00:00', label: 'С чего начать' },
      { tc: '01:10', label: 'Как устроен план' },
      { tc: '03:25', label: 'Номера и работы' },
      { tc: '06:40', label: 'Отметки и готовность' },
      { tc: '09:05', label: 'Варианты и избранное' },
    ],
  },
  {
    id: 'info:software',
    slug: 'software',
    title: 'Установка необходимого ПО',
    lead: 'Вводный блок',
    art: 'install',
    doneLabel: 'ПО установлено',
    timecodes: [
      { tc: '00:00', label: 'Что понадобится' },
      { tc: '00:50', label: 'Установка Python' },
      { tc: '04:15', label: 'Установка PyCharm' },
      { tc: '08:30', label: 'Первый запуск программы' },
      { tc: '11:20', label: 'Если что-то пошло не так' },
    ],
  },
  {
    id: 'info:farewell',
    slug: 'farewell',
    title: 'The END',
    lead: 'Финал курса',
    display: ['THE', 'END'],
    art: 'finish',
    doneLabel: 'Курс пройден',
    timecodes: [
      { tc: '00:00', label: 'Что дальше' },
      { tc: '01:30', label: 'Как повторять перед экзаменом' },
      { tc: '04:00', label: 'В день экзамена' },
      { tc: '06:15', label: 'Напутствие' },
    ],
  },
];

/** Блок по сегменту URL (для страницы). */
export function infoBlockBySlug(slug: string): InfoBlock | undefined {
  return INFO_BLOCKS.find((b) => b.slug === slug);
}

/** Блок по id отметки (для маршрута). */
export function infoBlockById(id: string): InfoBlock | undefined {
  return INFO_BLOCKS.find((b) => b.id === id);
}

/** Ссылка на страницу блока. */
export function infoHref(courseId: string, slug: string): string {
  return `/learn/${courseId}/info/${slug}`;
}
