import type { ReactNode } from 'react';

import { ProfileShell } from '@/components/profile/ProfileShell';

/**
 * Профиль ВНУТРИ курса — остаётся в пространстве курса (шапка CourseHeader из
 * родительского learn-layout сохраняется). ProfileShell получает базовый путь
 * курса, поэтому его боковая навигация ведёт на `/learn/[id]/profile/*`, а не наружу.
 */
export default function CourseProfileLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: { courseId: string };
}) {
  return <ProfileShell basePath={`/learn/${params.courseId}/profile`}>{children}</ProfileShell>;
}
