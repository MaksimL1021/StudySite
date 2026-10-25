import { notFound } from 'next/navigation';

import { InfoScreen } from '@/components/learn/info/InfoScreen';
import { courseHasInfoBlock } from '@/lib/course-profile';
import { infoBlockBySlug } from '@/lib/info-blocks';

export function generateMetadata({ params }: { params: { slug: string } }) {
  const block = infoBlockBySlug(params.slug);
  return { title: block ? `${block.title}, курс SFC` : 'Блок курса, SFC' };
}

/** Страница информационного блока маршрута: /learn/<курс>/info/<slug>. */
export default function InfoPage({ params }: { params: { courseId: string; slug: string } }) {
  const block = infoBlockBySlug(params.slug);
  // Блок должен и существовать, и входить в маршрут этого курса: «Установку ПО» во
  // второй части не открываем и по прямой ссылке.
  if (!block || !courseHasInfoBlock(params.courseId, params.slug)) notFound();
  return <InfoScreen courseId={params.courseId} block={block} />;
}
