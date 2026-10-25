import { CourseShell } from '@/components/learn/CourseShell';

/**
 * Course-interior shell. The global course header (Confluence «Навигация курса»)
 * replaces the site header here; the site Header/Footer hide themselves on
 * /learn/* (see components/layout/Header.tsx). No footer inside a course.
 *
 * CourseShell (client) gates the area on login and loads the user's course
 * progress once, sharing it with the header and every screen via context.
 */
export default function CourseLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { courseId: string };
}) {
  return <CourseShell courseId={params.courseId}>{children}</CourseShell>;
}
