'use client';

/**
 * Client hooks that assemble full `Course` objects from three sources:
 * editorial content (local `COURSE_CONTENT`), commercial fields (course service,
 * public — fetched once and cached), and the current user's access grants (from
 * the auth context, kept fresh by `refreshAccess`).
 */

import { useEffect, useMemo, useState } from 'react';

import { useAuth } from './auth';
import { getCourses } from './course-api';
import { assembleCourse, COURSE_CONTENT, type Course } from './courses';
import type { CourseCommercial } from './types';

let commercialCache: Promise<CourseCommercial[]> | null = null;

function loadCommercial(): Promise<CourseCommercial[]> {
  commercialCache ??= getCourses().catch((err) => {
    commercialCache = null;
    throw err;
  });
  return commercialCache;
}

/** Assemble the full catalogue (editorial ⊕ commercial ⊕ ownership). */
export function useCourses(): { courses: Course[]; loading: boolean } {
  const { myAccess } = useAuth();
  const [commercial, setCommercial] = useState<CourseCommercial[] | null>(null);

  useEffect(() => {
    let active = true;
    loadCommercial()
      .then((data) => {
        if (active) setCommercial(data);
      })
      .catch(() => {
        if (active) setCommercial([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const courses = useMemo<Course[]>(() => {
    if (commercial === null) return [];
    return COURSE_CONTENT.flatMap((content) => {
      const priced = commercial.find((c) => c.id === content.id);
      if (priced === undefined) return [];
      const grant = myAccess.find((g) => g.course_id === content.id);
      return [assembleCourse(content, priced, grant)];
    });
  }, [commercial, myAccess]);

  return { courses, loading: commercial === null };
}

/** Assemble a single course by id (null while loading or if unknown). */
export function useCourse(id: string): { course: Course | null; loading: boolean } {
  const { courses, loading } = useCourses();
  const course = useMemo(() => courses.find((c) => c.id === id) ?? null, [courses, id]);
  return { course, loading };
}
