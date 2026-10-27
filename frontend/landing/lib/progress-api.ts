/** Progress API calls (progress service). Authed — takes the access token. */
import { apiFetch } from './api';

/** Kinds of per-course markers. Mirrors ProgressNamespace on the backend. */
export type ProgressNamespace =
  'plan' | 'variants' | 'python' | 'works' | 'announcements' | 'favorites' | 'solved' | 'failed';

export const PROGRESS_NAMESPACES: ProgressNamespace[] = [
  'plan',
  'variants',
  'python',
  'works',
  'announcements',
  'favorites',
  'solved',
  'failed',
];

/** Full progress of one user in one course: namespace → item ids (always all keys). */
export interface ProgressState {
  flags: Record<ProgressNamespace, string[]>;
}

/** Fetch the current user's whole progress for a course in one request. */
export function getProgress(courseId: string, token: string): Promise<ProgressState> {
  return apiFetch<ProgressState>(`/progress/${encodeURIComponent(courseId)}`, { token });
}

/** Set (`done`) or clear one marker. Idempotent; returns 204 (no body). */
export function setProgressFlag(
  courseId: string,
  namespace: ProgressNamespace,
  itemId: string,
  done: boolean,
  token: string,
): Promise<void> {
  return apiFetch<void>(`/progress/${encodeURIComponent(courseId)}/${namespace}`, {
    method: 'PUT',
    token,
    body: { item_id: itemId, done },
  });
}
