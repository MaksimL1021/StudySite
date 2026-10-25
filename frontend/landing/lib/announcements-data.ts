/**
 * Представление даты объявления. Сами объявления живут в сервисе `content`
 * (`lib/announcements-api.ts`), их пишет админ или помощник прямо на экране
 * «Объявления»; здесь остаётся только форматирование даты для карточки.
 */

const MONTHS = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
];

/** «2026-09-01» → «1 сентября 2026». Без длинного тире и без сокращений. */
export function formatAnnouncementDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

const MONTHS_SHORT = [
  'янв',
  'фев',
  'мар',
  'апр',
  'мая',
  'июн',
  'июл',
  'авг',
  'сен',
  'окт',
  'ноя',
  'дек',
];

/** «2026-10-13» → части для колонки даты на карточке: «13», «окт», «2026». */
export function announcementDateParts(iso: string): { day: number; month: string; year: number } {
  const [y, m, d] = iso.split('-').map(Number);
  return { day: d, month: MONTHS_SHORT[m - 1], year: y };
}
