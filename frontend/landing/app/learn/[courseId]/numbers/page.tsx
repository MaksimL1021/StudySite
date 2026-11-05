import { NumbersGrid } from '@/components/learn/numbers/NumbersGrid';

export const metadata = { title: 'Номера' };

export default function NumbersPage({ params }: { params: { courseId: string } }) {
  return <NumbersGrid courseId={params.courseId} />;
}
