import { NextRequest, NextResponse } from 'next/server';

/**
 * Content-Security-Policy с одноразовым nonce на каждый ответ.
 *
 * Зачем вообще: без CSP любая вставка скрипта в страницу исполняется. У нас на
 * экранах курса рендерится markdown (условия задач, объявления), то есть текст,
 * который пишут редакторы, а не разработчики, — это и есть главный вектор.
 *
 * Nonce, а не список доверенных адресов: Next раскладывает по странице свои
 * инлайновые скрипты, и запретить инлайн целиком нельзя, а разрешить его
 * целиком (`'unsafe-inline'`) значит не защититься вовсе. Next подставляет
 * nonce своим скриптам сам, увидев его в заголовке ЗАПРОСА, поэтому мы ставим
 * политику дважды: в запрос (для Next) и в ответ (для браузера).
 *
 * Цена, о которой стоит знать: nonce уникален на запрос, поэтому страницы
 * перестают отдаваться из пререндера и рендерятся на каждый заход. Для этого
 * сайта это несколько миллисекунд на страницу, а экраны курса и так были
 * динамическими.
 */
export function middleware(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64');
  // Next.js в dev исполняет модули через eval; без него гидратация не
  // запускается и LearnGate оставляет пустую страницу. В production eval запрещён.
  const devEval = process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : '';

  const policy = [
    "default-src 'self'",
    // 'wasm-unsafe-eval' и CDN — это курс Python: там CPython, собранный в
    // WebAssembly, грузится с jsdelivr в воркер и компилируется на лету. Без
    // первого браузер не даст собрать wasm-модуль, без второго воркер не
    // подтянет сам Pyodide (lib/py-runner.ts).
    `script-src 'self' 'nonce-${nonce}' 'wasm-unsafe-eval'${devEval} https://cdn.jsdelivr.net`,
    // 'strict-dynamic' намеренно НЕ используем: под ним список адресов
    // игнорируется, а importScripts внутри воркера разные браузеры трактуют
    // по-разному. Цена strict-dynamic — риск уронить курс Python в чьём-то
    // браузере, выгода на фоне nonce небольшая.
    //
    // Воркер Pyodide собирается из Blob, отсюда blob: (child-src — для
    // браузеров, которые ещё не знают worker-src).
    "worker-src 'self' blob:",
    "child-src 'self' blob:",
    // Сам Pyodide и его пакеты докачиваются с того же CDN уже из воркера.
    "connect-src 'self' https://cdn.jsdelivr.net",
    // Картинки задач и разборы идут с нашего же origin (путь бакета), data: —
    // мелкие встроенные иконки, blob: — кадры, которые рисует плеер.
    "img-src 'self' data: blob:",
    "media-src 'self' blob:",
    // Инлайновые стили оставляем: их расставляет сам Next, и nonce на них не
    // вешает. На XSS это влияет мало, стили кода не исполняют.
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self' data:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    // Сайт нельзя открыть в чужом фрейме: своих фреймов у нас нет.
    "frame-ancestors 'none'",
  ].join('; ');

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-nonce', nonce);
  // Именно этот заголовок Next читает, чтобы подставить nonce своим скриптам.
  // Он ставится ВСЕГДА, в том числе в режиме «только жалобы»: иначе в этом
  // режиме nonce не появился бы, и жалобы были бы ложные.
  requestHeaders.set('content-security-policy', policy);

  const response = NextResponse.next({ request: { headers: requestHeaders } });

  // Рубильник на случай, если политика что-то сломает: CSP_REPORT_ONLY=true
  // оставляет только жалобы в консоли браузера, ничего не блокируя.
  const header =
    process.env.CSP_REPORT_ONLY === 'true'
      ? 'content-security-policy-report-only'
      : 'content-security-policy';
  response.headers.set(header, policy);

  return response;
}

export const config = {
  // Статику проверять незачем: политика нужна документам. Исключение заметно
  // экономит время на каждом запросе за картинкой или чанком.
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|icon.png|icon.svg|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico|txt|xml|woff2?)$).*)',
  ],
};
