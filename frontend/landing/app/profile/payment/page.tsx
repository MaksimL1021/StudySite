import type { Metadata } from 'next';

import { PaymentAccess } from '@/components/profile/PaymentAccess';

export const metadata: Metadata = { title: 'Оплата и доступ, профиль SFC' };

export default function PaymentPage() {
  return <PaymentAccess />;
}
