/**
 * Клиент витрины «Варианты» (сервис `content`). Раньше варианты лежали в коде
 * фронта (`lib/variants-2025-26.ts`), теперь их правит админка, поэтому данные
 * приезжают с бэкенда.
 *
 * Чтение — как у остального контента, по активному доступу к курсу; запись
 * редактору, удаление админу.
 */

import { apiFetch, apiUploadProgress } from './api';
import type { Timecode } from './razbor';

export type { Timecode };

export interface VariantRow {
  /** Сегмент маршрута /learn/<курс>/variants/<id> и ключ отметки «решено». */
  id: string;
  year: string;
  section: string;
  name: string;
  source_url: string;
  /** Подписанная ссылка на файл нашего разбора; null — разбора нет, страница
   *  покажет пунктирную рамку вместо плеера. */
  video_url: string | null;
  /** Метки разбора. Пусто — разбор идёт без таймкодов. */
  timecodes: Timecode[];
  position: number;
}

/** Черновик варианта из формы админки: только витрина. Разбор (файл и таймкоды)
 *  заводится на самой странице варианта. */
export interface VariantDraft {
  id: string;
  year: string;
  section: string;
  name: string;
  source_url: string;
}

/** Вся витрина: свежий год сверху, внутри года порядок задаёт бэкенд. */
export function getVariants(course: string, token: string): Promise<VariantRow[]> {
  return apiFetch<VariantRow[]>(`/content/variants?course=${encodeURIComponent(course)}`, {
    token,
  });
}

/** Добавить вариант (редактор). */
export function createVariant(draft: VariantDraft, token: string): Promise<VariantRow> {
  return apiFetch<VariantRow>('/content/variants', { method: 'POST', body: draft, token });
}

/** Переписать вариант (редактор). id не меняется. */
export function updateVariant(
  id: string,
  draft: Omit<VariantDraft, 'id'>,
  token: string,
): Promise<VariantRow> {
  return apiFetch<VariantRow>(`/content/variants/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: draft,
    token,
  });
}

/** Убрать вариант из витрины вместе с файлом разбора (админ). */
export function deleteVariant(id: string, token: string): Promise<void> {
  return apiFetch<void>(`/content/variants/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    token,
  });
}

/**
 * Завести или переписать разбор варианта (редактор): файл и таймкоды. Файл
 * необязателен, когда разбор уже есть, — тогда меняются только таймкоды, и сотни
 * мегабайт заново не едут. Устроено как разбор работы номера.
 */
export function saveVariantVideo(
  id: string,
  draft: { timecodes: Timecode[]; file?: File | null },
  token: string,
  onProgress?: (percent: number) => void,
): Promise<VariantRow> {
  const form = new FormData();
  form.append('timecodes', JSON.stringify(draft.timecodes));
  if (draft.file) form.append('file', draft.file);
  return apiUploadProgress<VariantRow>(
    `/content/variants/${encodeURIComponent(id)}/video`,
    form,
    token,
    { onProgress },
  );
}

/** Убрать разбор варианта (админ): сам вариант остаётся в витрине. */
export function deleteVariantVideo(id: string, token: string): Promise<VariantRow> {
  return apiFetch<VariantRow>(`/content/variants/${encodeURIComponent(id)}/video`, {
    method: 'DELETE',
    token,
  });
}
