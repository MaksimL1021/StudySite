import type { Metadata } from 'next';

import { UserRoles } from '@/components/profile/UserRoles';

export const metadata: Metadata = { title: 'Пользователи' };

export default function CourseProfileUsersPage() {
  return <UserRoles />;
}
