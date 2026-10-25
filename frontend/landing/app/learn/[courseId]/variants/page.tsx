import { VariantsScreen } from '@/components/learn/VariantsScreen';

export const metadata = { title: 'Варианты, курс SFC' };

export default function VariantsPage({ params }: { params: { courseId: string } }) {
  return <VariantsScreen courseId={params.courseId} />;
}
