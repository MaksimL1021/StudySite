import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { CoursePage } from '@/components/course/CoursePage';
import { COURSE_CONTENT, getCourseContent } from '@/lib/courses';

export function generateStaticParams() {
  return COURSE_CONTENT.map((course) => ({ id: course.id }));
}

export function generateMetadata({ params }: { params: { id: string } }): Metadata {
  const content = getCourseContent(params.id);
  if (!content) return {};
  return { title: `${content.title}, SFC`, description: content.desc };
}

export default function Page({ params }: { params: { id: string } }) {
  const content = getCourseContent(params.id);
  if (!content) notFound();
  return <CoursePage content={content} />;
}
