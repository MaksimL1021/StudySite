import { FavoritesScreen } from '@/components/learn/favorites/FavoritesScreen';

export const metadata = { title: 'Избранное, курс SFC' };

export default function FavoritesPage({ params }: { params: { courseId: string } }) {
  return <FavoritesScreen courseId={params.courseId} />;
}
