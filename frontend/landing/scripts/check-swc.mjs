/**
 * Проверка, что нативный бинарь SWC, которым Next собирает проект, реально
 * установился и грузится.
 *
 * Зачем отдельная проверка: пакеты `@next/swc-*` приезжают ОПЦИОНАЛЬНЫМИ
 * зависимостями, и если npm не смог скачать нужный, `npm ci` всё равно
 * завершается успехом. В Docker такой слой оседает в кэше сборки, и дальше
 * КАЖДЫЙ деплой падает уже на `next build` («Failed to load SWC binary»), ничего
 * не переустанавливая: ровно так 01.10.2026 встал автодеплой, и чинить пришлось
 * чисткой кэша на сервере. Падать должен слой с установкой, а не сборка через
 * слой-другой.
 *
 * Платформу не угадываем: берём все установленные `@next/swc-*` и требуем, чтобы
 * грузился хотя бы один. На alpine/x64 их ставится два (gnu и musl), а рабочий
 * ровно один — и это нормально.
 *
 *     node scripts/check-swc.mjs
 */

import { readdirSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

let installed = [];
try {
  installed = readdirSync(new URL('../node_modules/@next/', import.meta.url)).filter((name) =>
    name.startsWith('swc-'),
  );
} catch {
  // Каталога @next нет вовсе — ниже скажем об этом словами.
}

const failures = [];
for (const name of installed) {
  try {
    require(`@next/${name}`);
    console.log(`SWC на месте: @next/${name}`);
    process.exit(0);
  } catch (error) {
    failures.push(`  @next/${name}: ${String(error.message).split('\n')[0]}`);
  }
}

console.error(
  installed.length === 0
    ? 'Ни одного пакета @next/swc-* не установлено: npm пропустил опциональную зависимость.'
    : `Ни один установленный бинарь SWC не грузится:\n${failures.join('\n')}`,
);
process.exit(1);
