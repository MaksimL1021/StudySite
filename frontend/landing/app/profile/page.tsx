import type { Metadata } from 'next';

import { PersonalData } from '@/components/profile/PersonalData';

export const metadata: Metadata = { title: 'Личные данные, профиль SFC' };

export default function ProfilePage() {
  return <PersonalData />;
}
