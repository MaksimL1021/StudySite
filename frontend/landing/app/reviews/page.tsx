import type { Metadata } from 'next';

import { ReviewsSection } from '@/components/reviews/ReviewsSection';

export const metadata: Metadata = {
  title: 'Отзывы, подготовка к ЕГЭ по информатике',
  description:
    'Отзывы учеников о подготовке к ЕГЭ по информатике: реальные баллы и истории тех, кто уже сдал.',
};

export default function ReviewsPage() {
  return <ReviewsSection />;
}
