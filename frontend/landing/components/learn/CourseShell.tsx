'use client';

import type { ReactNode } from 'react';

import { AnnouncementsProvider } from '@/lib/announcements';
import { CourseProgressProvider, LearnGate } from '@/lib/course-progress';
import { EditModeProvider } from '@/lib/edit-mode';
import { VariantsProvider } from '@/lib/variants';

import { CourseHeader } from './CourseHeader';

/**
 * Client shell for the whole course interior: gates the area on login, then loads
 * the course progress and the announcements feed once and shares them (header +
 * all screens) via context. The server-rendered page tree is passed through as
 * `children`.
 */
export function CourseShell({ courseId, children }: { courseId: string; children: ReactNode }) {
  return (
    <LearnGate>
      <CourseProgressProvider courseId={courseId}>
        <AnnouncementsProvider courseId={courseId}>
          <VariantsProvider courseId={courseId}>
            <EditModeProvider>
              <CourseHeader courseId={courseId} />
              {children}
            </EditModeProvider>
          </VariantsProvider>
        </AnnouncementsProvider>
      </CourseProgressProvider>
    </LearnGate>
  );
}
