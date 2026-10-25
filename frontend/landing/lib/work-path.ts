/**
 * Путь до работы и до задачи: «№19–21 Теория игр / Классная работа / Одна куча / Задача 3».
 *
 * Правило одно на всё приложение, поэтому и модуль один: путь показывается и в
 * «Избранном» над задачей, и на самой задаче внутри работы, и разъехаться эти два
 * места не должны.
 *
 * Номер всегда идёт вместе со своей темой, а название работы добавляется только
 * там, где без него работы не различить: если в грани работа одна, её название в
 * пути лишнее (на карточке оно всё равно видно). Классные и домашние считаются
 * независимо: в одном номере у КР путь может быть длинным, а у ДЗ коротким.
 *
 * У повторений своего названия нет: вид работы и есть «Повторение N». Так же
 * подписана работа без названия от редактора: «№24 … / Классная работа 4».
 *
 * Название работы в путь берётся из админки (`content_blocks`) через `WorkLabel`,
 * поэтому все экраны обязаны собирать работы с названиями (`toFaces(detail)`,
 * скелет курса): переименовали работу, и путь меняется везде сам.
 */

import type { Face } from './content-api';
import type { WorkLabel } from './number-content';
import { getCard } from './numbers-data';

const FACE_LABEL: Record<Face, string> = {
  kr: 'Классная работа',
  dz: 'Домашнее задание',
  // «Повторение» сюда не попадает: у него вид работы несёт номер («Повторение 2»),
  // и он берётся из подписи самой работы.
  repeat: 'Повторение',
  new: 'New',
};

/** «№19–21 Теория игр». Без темы (номера нет в кодификаторе) — просто «№19–21». */
function numberLabel(number: string): string {
  const card = getCard(number);
  if (!card) return `№${number}`;
  return card.topic ? `${card.label} ${card.topic}` : card.label;
}

/** Части пути до работы, от номера к работе. */
export function workSegments(number: string, face: Face, block: WorkLabel): string[] {
  const head = numberLabel(number);
  // У повторения вид работы и есть его подпись: «Повторение 2».
  // Без названия от редактора подпись по умолчанию уже несёт вид работы
  // («Классная работа 4»), и «Классная работа / Классная работа 4» было бы
  // повтором. Так же выглядит работа, у которой редактор стёр название.
  if (face === 'repeat' || !block.named) return [head, block.defaultTitle];
  // У ньюшки название в пути всегда, иначе её не отличить от соседних.
  if (face === 'new' || block.several) return [head, FACE_LABEL[face], block.title];
  return [head, FACE_LABEL[face]];
}

/**
 * Путь от вида работы и дальше, без номера: «Классная работа / Аналитические
 * задачи», «Домашнее задание», «Повторение 2». Так работа подписана под плеером и
 * в «Плане», где номер уже стоит рядом.
 */
export function workTrail(number: string, face: Face, block: WorkLabel): string {
  return workSegments(number, face, block).slice(1).join(' / ');
}

/** «№1 Анализ информационных моделей / Классная работа». */
export function workPath(number: string, face: Face, block: WorkLabel): string {
  return workSegments(number, face, block).join(' / ');
}

/**
 * Заголовок под плеером разбора: крупная цифра номера, под ней два уровня пути.
 * Сверху тема номера («IP адреса и маски»), снизу остаток пути от вида работы
 * («Классная работа / Аналитические задачи» или «Повторение 2»). Части те же,
 * что у `workSegments`, просто разложены по ролям. Номера без темы нет в
 * кодификаторе: тогда наверху стоит сам номер.
 */
export function workHeading(
  number: string,
  face: Face,
  block: WorkLabel,
): { num: string; topic: string; trail: string[] } {
  const card = getCard(number);
  const label = card?.label ?? `№${number}`;
  return {
    num: label.replace(/^№/, ''),
    topic: card?.topic || label,
    trail: workSegments(number, face, block).slice(1),
  };
}

/** То же плюс «/ Задача N». `index` нулевой, как в степпере разбора. */
export function taskPath(number: string, face: Face, block: WorkLabel, index: number): string {
  return [...workSegments(number, face, block), `Задача ${index + 1}`].join(' / ');
}
