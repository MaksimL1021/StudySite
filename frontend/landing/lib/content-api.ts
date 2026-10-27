/**
 * Клиент сервиса `content`: каталог задач по номерам. Картинки заданий приходят
 * коротко-живущими подписанными ссылками (`image_url`) — их отдаёт бэкенд из
 * объектного хранилища, сам сервис байты не проксирует. Ответ задачи едет вместе
 * с ней (`answer`): по нему «Показать ответ» и проверка ввода в ДЗ (`lib/task-check`).
 */

import { apiFetch, apiUpload, apiUploadProgress } from './api';
import type { Timecode } from './razbor';

export type { Timecode };

export type Face = 'kr' | 'dz' | 'new' | 'repeat';

export interface ContentTask {
  id: string;
  number: string;
  subnumber: number;
  /** Слаг папки-грани из выгрузки (для тематической подгруппировки). */
  gran_slug: string;
  /** Каноническая грань приложения; null — пока не распознана. */
  face: Face | null;
  /** Подписанная ссылка на скриншот условия. null, когда условие уже есть текстом
   *  (`body_text`) — такой скриншот не показывается, и бэкенд его не подписывает. */
  image_url: string | null;
  /** Ответ задачи (из имени файла выгрузки); null — пока не известен. */
  answer: string | null;
  /** Текст условия (markdown), если задача только текстовая. null → рисуем картинку
   *  (в задании есть рисунок/схема). */
  body_text: string | null;
  /** Подписанная ссылка на картинку-иллюстрацию «гибридной» задачи: условие идёт
   *  текстом (`body_text`), а непереводимый фрагмент (граф-схема, чертёж) рисуется
   *  картинкой ПОД текстом. null → иллюстрации нет. */
  figure_url: string | null;
  /** Подписанная ссылка на приложенный файл с входными данными (задачи, которые
   *  нужно решать программой). null → скачивать нечего. */
  file_url: string | null;
  /** Второй приложенный файл («Б» вариант, например №27) — не null только вместе
   *  с file_url; тогда рисуем две подписанные кнопки «А»/«Б» вместо одной. */
  file_url_b: string | null;
}

/** Название работы (блока грани), заданное редактором. Слаг работы менять нельзя —
 *  по нему стоят отметки «пройдено», — поэтому название ходит рядом с ним. Работы
 *  без своего названия в списке просто нет: подпись ей считает фронт. */
export interface BlockTitle {
  gran_slug: string;
  title: string;
}

export interface NumberDetail {
  id: string;
  tasks: ContentTask[];
  blocks: BlockTitle[];
}

export interface FaceBlocks {
  face: Face;
  blocks: string[];
}

export interface NumberSkeleton {
  id: string;
  faces: FaceBlocks[];
  /** Названия работ, заданные редактором (как `NumberDetail.blocks`). */
  blocks?: BlockTitle[];
}

// Контент платный: во все запросы идёт `course`, бэкенд гейтит по доступу к курсу.

/** Лёгкий скелет всех номеров (грани → id блоков) для подсчёта готовности. */
export function getSkeleton(course: string, token: string): Promise<NumberSkeleton[]> {
  return apiFetch<NumberSkeleton[]>(`/content/skeleton?course=${encodeURIComponent(course)}`, {
    token,
  });
}

/** Номер с задачами и подписанными ссылками на картинки. */
export function getNumberContent(
  course: string,
  number: string,
  token: string,
): Promise<NumberDetail> {
  return apiFetch<NumberDetail>(
    `/content/numbers/${encodeURIComponent(number)}?course=${encodeURIComponent(course)}`,
    { token },
  );
}

// Правка контента из админки. Доступна редакторам (админ и помощники); ученику
// эндпоинты отвечают 403, поэтому кнопки ему и не показываем.

/** Видео-разбор одной работы (блока грани) номера. Файл лежит в нашем хранилище,
 *  сюда приходит коротко живущая подписанная ссылка. */
export interface WorkVideo {
  id: string;
  number: string;
  gran_slug: string;
  video_url: string;
  timecodes: Timecode[];
}

/** Разборы всех работ номера: по одному на блок. */
export function getNumberVideos(
  course: string,
  number: string,
  token: string,
): Promise<WorkVideo[]> {
  return apiFetch<WorkVideo[]>(
    `/content/numbers/${encodeURIComponent(number)}/videos?course=${encodeURIComponent(course)}`,
    { token },
  );
}

/**
 * Завести или переписать разбор работы (редактор). Файл необязателен: без него
 * меняются только таймкоды, и сотни мегабайт заново не едут.
 */
export function saveWorkVideo(
  draft: { number: string; gran_slug: string; timecodes: Timecode[]; file?: File | null },
  token: string,
  onProgress?: (percent: number) => void,
): Promise<WorkVideo> {
  const form = new FormData();
  form.append('number', draft.number);
  form.append('gran_slug', draft.gran_slug);
  form.append('timecodes', JSON.stringify(draft.timecodes));
  if (draft.file) form.append('file', draft.file);
  return apiUploadProgress<WorkVideo>('/content/videos', form, token, { onProgress });
}

/** Назвать работу номера (редактор). Пустое название возвращает подпись по
 *  умолчанию. В ответе — все названия номера, уже с учётом правки. */
export function saveBlockTitle(
  draft: { number: string; gran_slug: string; title: string },
  token: string,
): Promise<BlockTitle[]> {
  return apiFetch<BlockTitle[]>('/content/blocks', { method: 'PUT', body: draft, token });
}

/** Убрать название работы (админ): она вернётся к подписи по умолчанию. */
export function deleteBlockTitle(number: string, block: string, token: string): Promise<void> {
  return apiFetch<void>(
    `/content/blocks?number=${encodeURIComponent(number)}&block=${encodeURIComponent(block)}`,
    { method: 'DELETE', token },
  );
}

/** Убрать разбор работы (админ). */
export function deleteWorkVideo(number: string, block: string, token: string): Promise<void> {
  return apiFetch<void>(
    `/content/videos?number=${encodeURIComponent(number)}&block=${encodeURIComponent(block)}`,
    { method: 'DELETE', token },
  );
}

/**
 * Бывают ли в номере приложенные файлы — считается бэкендом по его собственным
 * задачам. По шаблону админка показывает кнопки файлов, и он же валидирует
 * замену: у №27 к каждой задаче по два файла входных данных, а у №5 их нет вовсе.
 */
export interface NumberTemplate {
  number: string;
  allows_file: boolean;
  allows_file_b: boolean;
  /** Расширения приложенных файлов, которые в номере уже встречаются. */
  file_suffixes: string[];
}

/** Шаблон номера (только редактору). */
export function getNumberTemplate(number: string, token: string): Promise<NumberTemplate> {
  return apiFetch<NumberTemplate>(`/content/numbers/${encodeURIComponent(number)}/template`, {
    token,
  });
}

/** Поправить ответ задачи. Пустая строка стирает ответ («пока не известен»). */
export function updateTaskAnswer(
  taskId: string,
  answer: string,
  token: string,
): Promise<ContentTask> {
  return apiFetch<ContentTask>('/content/tasks/answer', {
    method: 'PATCH',
    body: { task_id: taskId, answer },
    token,
  });
}

/** Какой из приложенных файлов задачи меняем: основной или второй вариант. */
export type FileSlot = 'a' | 'b';

/** Переписать условие задачи (расшифровка скриншота в markdown). Пустая строка
 *  возвращает условие к картинке. */
export function updateTaskBody(
  taskId: string,
  bodyText: string,
  token: string,
): Promise<ContentTask> {
  return apiFetch<ContentTask>('/content/tasks/body', {
    method: 'PATCH',
    body: { task_id: taskId, body_text: bodyText },
    token,
  });
}

/** Снять приложенный файл (админ): объект удаляется из хранилища. */
export function detachTaskFile(
  taskId: string,
  slot: FileSlot,
  token: string,
): Promise<ContentTask> {
  return apiFetch<ContentTask>(
    `/content/tasks/file?task_id=${encodeURIComponent(taskId)}&slot=${slot}`,
    { method: 'DELETE', token },
  );
}

/** Заменить приложенный файл с входными данными. */
export function replaceTaskFile(
  taskId: string,
  slot: FileSlot,
  file: File,
  token: string,
): Promise<ContentTask> {
  const form = new FormData();
  form.append('task_id', taskId);
  form.append('slot', slot);
  form.append('file', file);
  return apiUpload<ContentTask>('/content/tasks/file', form, token);
}
