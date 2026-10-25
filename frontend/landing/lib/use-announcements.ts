'use client';

import { useCallback } from 'react';

import { useAnnouncements } from './announcements';
import { useCourseProgress } from './course-progress';

/**
 * Per-user read-state for «Объявления» (namespace `announcements`). Shared by two
 * consumers on the same page — the feed (ticking a card) and the course header
 * (green «есть непрочитанные» dot) — which stay in sync automatically because both
 * read the same course-progress context. Read = manual tick only, per spec «Под
 * ключ · Раздел „Объявления"».
 *
 * Сами объявления приходят из `AnnouncementsProvider` (сервис content), поэтому
 * счётчик непрочитанного считается по реальной ленте курса.
 */
export function useAnnouncementsRead() {
  const { flags, ready: progressReady, setFlag } = useCourseProgress();
  const { items, ready: feedReady } = useAnnouncements();
  const read = flags.announcements;

  const toggle = useCallback(
    (id: string) => setFlag('announcements', id, !read.has(id)),
    [setFlag, read],
  );

  const unread = items.reduce((n, a) => (read.has(a.id) ? n : n + 1), 0);
  const ready = progressReady && feedReady;

  return { read, ready, toggle, unread, hasUnread: ready && unread > 0 };
}
