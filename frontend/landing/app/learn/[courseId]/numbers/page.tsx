import { NumbersGrid } from '@/components/learn/numbers/NumbersGrid';

export const metadata = { title: 'Номера, курс SFC' };

export default function NumbersPage({ params }: { params: { courseId: string } }) {
  return <NumbersGrid courseId={params.courseId} />;
}
