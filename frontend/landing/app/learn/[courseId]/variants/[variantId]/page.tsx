import { VariantScreen } from '@/components/learn/VariantScreen';

// Витрина вариантов платная и живёт в сервисе `content`, поэтому серверу список
// недоступен: ни заголовок по имени варианта, ни notFound() здесь построить
// нельзя. Неизвестный id разбирает сам экран (клиентский), он же показывает
// загрузку, пока витрина едет.
export const metadata = { title: 'Вариант, курс SFC' };

export default function VariantPage({
  params,
}: {
  params: { courseId: string; variantId: string };
}) {
  return <VariantScreen courseId={params.courseId} variantId={params.variantId} />;
}
