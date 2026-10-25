import { redirect } from 'next/navigation';

import { COURSE_ID } from '@/lib/course-profile';

/**
 * Корень сайта: подводки здесь нет, сайт и есть курс.
 *
 * Вошедшего курс пустит дальше, а гостя оболочка курса отправит на вход, то
 * есть отдельная проверка сессии тут не нужна и лишнего кадра не будет.
 */
export default function RootPage() {
  redirect(`/learn/${COURSE_ID}`);
}
