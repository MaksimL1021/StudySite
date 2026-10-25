/** Course catalogue API calls (course service). Public — no token needed. */
import { apiFetch } from './api';
import type { CourseCommercial } from './types';

/** The whole commercial catalogue. */
export function getCourses(): Promise<CourseCommercial[]> {
  return apiFetch<CourseCommercial[]>('/courses');
}

/** One course's commercial fields by id. */
export function getCourse(id: string): Promise<CourseCommercial> {
  return apiFetch<CourseCommercial>(`/courses/${id}`);
}
