'use client';

import {
  accessState,
  buyState,
  getCourseDetail,
  DEFAULT_BENEFITS,
  type CourseContent,
} from '@/lib/courses';
import { useCourse } from '@/lib/use-courses';

import { CourseHero } from './CourseHero';
import { CourseVideo } from './CourseVideo';
import { CourseBenefits } from './CourseBenefits';
import { CoursePricing } from './CoursePricing';

/**
 * Client wrapper for the shared course-page template. Editorial blocks (hero,
 * benefits, video) render immediately from local `content`; the pricing / buy
 * zone waits for the assembled course (commercial + ownership from the backend)
 * and switches on the purchase state. The body is identical for everyone.
 */
export function CoursePage({ content }: { content: CourseContent }) {
  const { course } = useCourse(content.id);
  const detail = getCourseDetail(content);

  return (
    <>
      <CourseHero course={content} detail={detail} />
      <CourseBenefits items={detail.benefits ?? DEFAULT_BENEFITS} course={content} />
      {detail.hasVideo && <CourseVideo title={detail.videoTitle} />}
      {course && <CoursePricing course={course} state={buyState(course, accessState(course))} />}
    </>
  );
}
