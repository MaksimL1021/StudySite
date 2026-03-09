/*
 * api.js — Модуль для работы с API.
 * Централизует все fetch-запросы к бэкенду. Импортируется из шаблонов.
 */

const API_BASE = '/api/v1';

async function request(method, path, body = null) {
    const opts = {
        method,
        headers: { 'Content-Type': 'application/json' },
    };
    if (body) opts.body = JSON.stringify(body);

    const res = await fetch(`${API_BASE}${path}`, opts);
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || res.statusText);
    }
    return res.json();
}

export const api = {
    get:    (path)        => request('GET', path),
    post:   (path, body)  => request('POST', path, body),
    put:    (path, body)  => request('PUT', path, body),
    delete: (path)        => request('DELETE', path),
};
