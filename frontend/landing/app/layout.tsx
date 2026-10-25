import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { Inter } from 'next/font/google';
import localFont from 'next/font/local';

import { Header } from '@/components/layout/Header';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { AuthProvider } from '@/lib/auth';

import './globals.css';

const inter = Inter({
  subsets: ['latin', 'cyrillic'],
  variable: '--font-inter',
  display: 'swap',
});

// Знаки логики и сравнения (¬ ∧ ∨ ≡ ∈ ∉ ≤ ≥ ≠ и стрелки) из Noto Sans Math: в Inter
// ∧ ∨ ≡ ∈ нет вовсе, и браузер брал их из системного шрифта, разного на каждом
// устройстве и мельче букв. Файл урезан до этих 13 знаков (4 КБ), unicode-range не
// пускает шрифт на остальной текст. Подключается только в условиях задач и формулах
// (`--font-logic` в .condText и .tex), UI-стрелки «← К номеру» остаются в Inter.
// size-adjust 106% подобран по замеру: ∧ встаёт чуть выше строчных Inter, ось знака
// совпадает с осью «+» и «=». ascent/descent-override равны метрикам Inter (с поправкой
// на size-adjust), чтобы строка со знаком не росла: свои у Noto Sans Math выше.
const logic = localFont({
  src: './fonts/logic-ops.woff2',
  variable: '--font-logic',
  display: 'swap',
  adjustFontFallback: false,
  declarations: [
    {
      prop: 'unicode-range',
      value:
        'U+00AC, U+2190, U+2192, U+2194, U+21D2, U+2208, U+2209, U+2227, U+2228, U+2260, U+2261, U+2264, U+2265',
    },
    { prop: 'size-adjust', value: '106%' },
    { prop: 'ascent-override', value: '91.4%' },
    { prop: 'descent-override', value: '22.8%' },
  ],
});

export const metadata: Metadata = {
  title: 'SFC, подготовка к ЕГЭ по информатике',
  description: 'Авторские курсы для подготовки к ЕГЭ по информатике. Понимание вместо зубрёжки.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // Чтение заголовка переводит ВЕСЬ сайт в динамический рендеринг, и это
  // здесь ради CSP, а не ради самого заголовка. Nonce в политике уникален на
  // каждый ответ (middleware.ts), а пререндеренная страница отдаёт один и тот
  // же HTML всем: nonce в него Next не подставляет вовсе, и тогда ВСЕ его
  // скрипты отлетают по политике, то есть страница просто перестаёт работать.
  // Проверено на собранном сервере: до этой строки на главной было 13 тегов
  // script и ни одного nonce, на динамических экранах курса nonce стоял.
  //
  // Цена: страницы больше не отдаются из пререндера. Для этого сайта это
  // миллисекунды на запрос, а экраны курса и так были динамическими.
  headers();

  return (
    <html lang="ru" className={`${inter.variable} ${logic.variable}`}>
      <body>
        <AuthProvider>
          <Header />
          <main>{children}</main>
          <SiteFooter />
        </AuthProvider>
      </body>
    </html>
  );
}
