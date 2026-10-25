import type { Metadata } from 'next';

import { PurchaseHistory } from '@/components/profile/PurchaseHistory';

export const metadata: Metadata = { title: 'История покупок, профиль SFC' };

export default function HistoryPage() {
  return <PurchaseHistory />;
}
