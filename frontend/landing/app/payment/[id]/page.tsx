import type { Metadata } from 'next';

import { PaymentReturn } from '@/components/payment/PaymentReturn';

export const metadata: Metadata = { title: 'Оплата, SFC' };

export default function PaymentReturnPage({ params }: { params: { id: string } }) {
  return <PaymentReturn paymentId={params.id} />;
}
