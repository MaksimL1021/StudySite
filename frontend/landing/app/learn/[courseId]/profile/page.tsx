import type { Metadata } from 'next';

import { PersonalData } from '@/components/profile/PersonalData';

export const metadata: Metadata = { title: 'Личные данные, курс SFC' };

export default function CourseProfilePage() {
  return <PersonalData />;
}
