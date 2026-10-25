import type { Metadata } from 'next';

import { PlanScreen } from '@/components/learn/PlanScreen';

export const metadata: Metadata = {
  title: 'План курса, SFC',
};

/** «План» — стартовый экран курса (в шапке активен раздел «План»). */
export default function PlanPage({ params }: { params: { courseId: string } }) {
  return <PlanScreen courseId={params.courseId} />;
}
