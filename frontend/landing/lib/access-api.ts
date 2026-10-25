/** Access API calls (access service). Authed — takes the access token. */
import { apiFetch } from './api';
import type { AccessGrant } from './types';

/** The current user's course access grants. */
export function getMyAccess(token: string): Promise<AccessGrant[]> {
  return apiFetch<AccessGrant[]>('/access/me', { token });
}
