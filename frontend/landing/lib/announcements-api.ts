/**
 * Клиент ленты объявлений курса (сервис `content`). Чтение открыто всем, у кого
 * есть активный доступ к курсу; запись — только редакторам (админ и помощники),
 * роль проверяет бэкенд по access-токену.
 */

import { apiFetch } from './api';

export interface Announcement {
  id: string;
  course_id: string;
  /** ISO-дата «YYYY-MM-DD»: под ней объявление стоит в ленте (ключ сортировки). */
  date: string;
  title: string;
  text: string;
}

/** Черновик объявления: то, что редактор набирает в форме. */
export interface AnnouncementDraft {
  date: string;
  title: string;
  text: string;
}

/** Лента курса, новое сверху (порядок задаёт бэкенд). */
export function getAnnouncements(course: string, token: string): Promise<Announcement[]> {
  return apiFetch<Announcement[]>(`/content/announcements?course=${encodeURIComponent(course)}`, {
    token,
  });
}

/** Опубликовать объявление в курсе (редактор). */
export function createAnnouncement(
  course: string,
  draft: AnnouncementDraft,
  token: string,
): Promise<Announcement> {
  return apiFetch<Announcement>(`/content/announcements?course=${encodeURIComponent(course)}`, {
    method: 'POST',
    body: draft,
    token,
  });
}

/** Переписать объявление (редактор). id и отметки «прочитано» сохраняются. */
export function updateAnnouncement(
  id: string,
  draft: AnnouncementDraft,
  token: string,
): Promise<Announcement> {
  return apiFetch<Announcement>(`/content/announcements/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: draft,
    token,
  });
}

/** Удалить объявление (редактор). */
export function deleteAnnouncement(id: string, token: string): Promise<void> {
  return apiFetch<void>(`/content/announcements/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    token,
  });
}
