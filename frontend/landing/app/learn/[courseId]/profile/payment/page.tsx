import type { Metadata } from 'next';

import { PaymentAccess } from '@/components/profile/PaymentAccess';

export const metadata: Metadata = { title: 'Оплата и доступ, курс SFC' };

export default function CourseProfilePaymentPage() {
  return <PaymentAccess />;
}
