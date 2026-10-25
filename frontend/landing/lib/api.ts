/**
 * Same-origin API client. The gateway (nginx) routes `/api/*` to the backend in
 * production; in dev a Next rewrite proxies to the local auth service — so the
 * browser always talks to one origin (no CORS, no hardcoded host/port).
 *
 * Клиент сам чинит протухший access-токен: на 401 он один раз переподписывается
 * по refresh и повторяет запрос. Без этого любой экран, который сходил в API со
 * старым токеном (вкладка пролежала дольше часа), получал 401 и оставался в
 * своём «загружается» навсегда: сессию-то AuthProvider параллельно обновлял, но
 * повторить неудавшийся запрос было некому.
 */
import { clearTokens, getRefreshToken, storeTokens } from './token-store';
import type { TokenPair } from './types';

export const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? '/api';

/** Error carrying the HTTP status and the backend's `detail` message. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  token?: string | null;
}

/** Запрос обновления токенов, который идёт в полёте. Держим один на всё
 *  приложение: экранов, упершихся в 401, обычно несколько сразу (контент, прогресс,
 *  объявления), и каждому переподписываться отдельно — лишние round-trip'ы и гонка
 *  за localStorage. */
let refreshInFlight: Promise<string | null> | null = null;

/** Обменять refresh на свежую пару токенов; null — refresh не годится (тогда
 *  токены стираются и экран уводит на /login общим гейтом). */
function refreshAccessToken(): Promise<string | null> {
  if (refreshInFlight !== null) return refreshInFlight;
  const refreshToken = getRefreshToken();
  if (refreshToken === null) return Promise.resolve(null);

  const attempt = (async (): Promise<string | null> => {
    try {
      const response = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });
      if (!response.ok) {
        // Сессия действительно кончилась (refresh просрочен/подделан) — чистим
        // хранилище. На 5xx токены НЕ трогаем: сервер может отвечать плохо
        // временно, а выкинутый из аккаунта ученик теряет сессию насовсем.
        if (response.status === 401 || response.status === 403) clearTokens();
        return null;
      }
      const tokens = (await response.json()) as TokenPair;
      storeTokens(tokens);
      return tokens.access_token;
    } catch {
      // Сеть отвалилась — токены не трогаем: сессия может быть ещё жива.
      return null;
    }
  })();

  refreshInFlight = attempt;
  void attempt.finally(() => {
    if (refreshInFlight === attempt) refreshInFlight = null;
  });
  return attempt;
}

function send(path: string, options: RequestOptions, token: string | null): Promise<Response> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  return fetch(`${API_BASE}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
}

/** Склонение минут: 1 минуту, 2 минуты, 5 минут. */
function minutesWord(minutes: number): string {
  const tail = minutes % 100;
  if (tail >= 11 && tail <= 14) return 'минут';
  const last = minutes % 10;
  if (last === 1) return 'минуту';
  if (last >= 2 && last <= 4) return 'минуты';
  return 'минут';
}

/**
 * Текст для 429. Сервер говорит, сколько ждать, заголовком Retry-After, а его
 * `detail` по-английски и одинаков для всех лимитов: он намеренно не выдаёт,
 * на что именно сработал лимит. Поэтому фразу собираем здесь, в одном месте на
 * все экраны, а не ловим 429 в каждой форме.
 */
function tooManyAttemptsMessage(response: Response): string {
  const seconds = Number(response.headers.get('Retry-After'));
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return 'Слишком много попыток. Попробуйте позже.';
  }
  const minutes = Math.ceil(seconds / 60);
  return `Слишком много попыток. Попробуйте через ${minutes} ${minutesWord(minutes)}.`;
}

async function toResult<T>(response: Response): Promise<T> {
  if (response.status === 429) {
    throw new ApiError(429, tooManyAttemptsMessage(response));
  }
  if (!response.ok) {
    let detail = response.statusText;
    try {
      const data: unknown = await response.json();
      if (data && typeof data === 'object' && 'detail' in data) {
        detail = String((data as { detail: unknown }).detail);
      }
    } catch {
      /* non-JSON error body — keep statusText */
    }
    throw new ApiError(response.status, detail);
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

/** Отправка формы с файлом (multipart). Content-Type проставляет сам браузер —
 *  вместе с boundary, поэтому заголовок тут задавать нельзя. Логика 401 та же,
 *  что и у JSON-запросов: одна переподписка и повтор. */
export async function apiUpload<T>(
  path: string,
  form: FormData,
  token: string,
  options: { method?: string } = {},
): Promise<T> {
  const send = (bearer: string): Promise<Response> =>
    fetch(`${API_BASE}${path}`, {
      method: options.method ?? 'PUT',
      headers: { Authorization: `Bearer ${bearer}` },
      body: form,
    });

  const response = await send(token);
  if (response.status === 401) {
    const fresh = await refreshAccessToken();
    if (fresh !== null) return toResult<T>(await send(fresh));
  }
  return toResult<T>(response);
}

/**
 * Загрузка файла с полосой прогресса. Отличается от `apiUpload` только тем, что
 * идёт через XHR: у fetch нет событий отдачи, а разбор заливается минутами, и
 * проценты тут не украшение.
 *
 * Протухший токен здесь НЕ переподписываем, в отличие от остальных запросов:
 * повтор означал бы заново отправить сотни мегабайт. Редактор увидит 401 и
 * нажмёт «Сохранить» ещё раз, уже со свежей сессией.
 */
export function apiUploadProgress<T>(
  path: string,
  form: FormData,
  token: string,
  options: { method?: string; onProgress?: (percent: number) => void } = {},
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(options.method ?? 'PUT', `${API_BASE}${path}`);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.upload.onprogress = (e) => {
      if (options.onProgress && e.lengthComputable) {
        options.onProgress(Math.round((e.loaded / e.total) * 100));
      }
    };
    xhr.onload = () => {
      let detail = xhr.statusText;
      try {
        const data: unknown = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(data as T);
          return;
        }
        if (data && typeof data === 'object' && 'detail' in data) {
          detail = String((data as { detail: unknown }).detail);
        }
      } catch {
        /* не JSON — оставляем statusText */
      }
      reject(new ApiError(xhr.status, detail));
    };
    xhr.onerror = () => reject(new ApiError(0, 'Сеть оборвалась во время загрузки.'));
    xhr.send(form);
  });
}

/** Typed JSON fetch against the API; throws ApiError on non-2xx. */
export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const response = await send(path, options, options.token ?? null);

  // Запрос шёл с токеном и упёрся в 401 — пробуем один раз переподписаться.
  // Сам обмен refresh на токены исключаем, иначе получили бы рекурсию.
  const refreshable =
    response.status === 401 && Boolean(options.token) && !path.startsWith('/auth/refresh');
  if (refreshable) {
    const fresh = await refreshAccessToken();
    if (fresh !== null) return toResult<T>(await send(path, options, fresh));
  }

  return toResult<T>(response);
}
