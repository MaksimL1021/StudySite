import type { Metadata } from 'next';

import { AboutDial } from '@/components/about/AboutDial';

export const metadata: Metadata = {
  title: 'О себе, подготовка к ЕГЭ по информатике',
  description:
    'Никита: стобалльник ЕГЭ по информатике, студент IT-направления и репетитор. Средний балл учеников: 88 против 58 по стране.',
};

export default function AboutPage() {
  return <AboutDial />;
}
