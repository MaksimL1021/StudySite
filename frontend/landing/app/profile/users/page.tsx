import type { Metadata } from 'next';

import { UserRoles } from '@/components/profile/UserRoles';

export const metadata: Metadata = { title: 'Пользователи, профиль SFC' };

export default function ProfileUsersPage() {
  return <UserRoles />;
}
