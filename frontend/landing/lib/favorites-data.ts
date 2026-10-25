/**
 * Mock seed for the course-interior «Избранное» section (flagship «под ключ»).
 * Spec: Confluence «Под ключ · Раздел „Избранное"». Избранное is a cross-course
 * SHOWCASE of task cards the student starred in граней (КР / ДЗ / NEW /
 * Повторение) — it invents no card of its own. Each favourite carries the full
 * path shown in the card header (№ / раздел с порядковым / задача) and inherits
 * its card TYPE from the source: КР-type (solution with the answer at the end,
 * no input) or ДЗ-type (input + check, solution without the answer). Real
 * starring across граней lands with the course service; here we seed a set and
 * allow un-starring (persisted). Order in «Все» is by number (open question in
 * the spec).
 */

export type FavKind = 'kr' | 'dz';

export type FavTask = {
  id: string;
  /** номер (для локальной строки и группировки) */
  number: number;
  /** «№17» — как показывать номер */
  numberLabel: string;
  /** «КР1» / «ДЗ2» / «NEW» — раздел с его порядковым внутри номера */
  face: string;
  /** «Задача 3» */
  taskLabel: string;
  /** тип карточки, наследуется от грани-источника */
  kind: FavKind;
  /** ответ: у КР показывается в конце решения, у ДЗ сверяется с вводом */
  answer: string;
  /** таймкод, куда уводит гиперссылка в решении (к видео в исходном блоке) */
  jump: string;
};

export const FAVORITES_SEED: FavTask[] = [
  {
    id: 'fav-5-kr1-2',
    number: 5,
    numberLabel: '№5',
    face: 'КР1',
    taskLabel: 'Задача 2',
    kind: 'kr',
    answer: '42',
    jump: '03:20',
  },
  {
    id: 'fav-17-kr1-3',
    number: 17,
    numberLabel: '№17',
    face: 'КР1',
    taskLabel: 'Задача 3',
    kind: 'kr',
    answer: '128',
    jump: '12:40',
  },
  {
    id: 'fav-17-dz2-1',
    number: 17,
    numberLabel: '№17',
    face: 'ДЗ2',
    taskLabel: 'Задача 1',
    kind: 'dz',
    answer: '7',
    jump: '05:10',
  },
  {
    id: 'fav-24-new-1',
    number: 24,
    numberLabel: '№24',
    face: 'NEW',
    taskLabel: 'Задача 1',
    kind: 'kr',
    answer: 'BEGIN',
    jump: '00:50',
  },
  {
    id: 'fav-24-dz1-4',
    number: 24,
    numberLabel: '№24',
    face: 'ДЗ1',
    taskLabel: 'Задача 4',
    kind: 'dz',
    answer: '15',
    jump: '18:05',
  },
  {
    id: 'fav-25-dz1-2',
    number: 25,
    numberLabel: '№25',
    face: 'ДЗ1',
    taskLabel: 'Задача 2',
    kind: 'dz',
    answer: '360',
    jump: '09:30',
  },
];
