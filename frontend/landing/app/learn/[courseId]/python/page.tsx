import { notFound } from 'next/navigation';

import { PythonScreen } from '@/components/learn/python/PythonScreen';
import { courseProfile } from '@/lib/course-profile';

export const metadata = { title: 'Python, курс SFC' };

export default function PythonPage({ params }: { params: { courseId: string } }) {
  // У курса без Python раздела нет и в шапке: по прямой ссылке он тоже не открывается,
  // иначе ученик второй части попадал бы в программу годового курса.
  if (!courseProfile(params.courseId).python) notFound();
  return <PythonScreen courseId={params.courseId} />;
}
