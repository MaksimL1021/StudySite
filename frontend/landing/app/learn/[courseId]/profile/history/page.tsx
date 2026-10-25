import type { Metadata } from 'next';

import { PurchaseHistory } from '@/components/profile/PurchaseHistory';

export const metadata: Metadata = { title: 'История покупок, курс SFC' };

export default function CourseProfileHistoryPage() {
  return <PurchaseHistory />;
}
