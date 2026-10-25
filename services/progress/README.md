# progress service

Per-user, per-course learning progress. Content-agnostic: every trackable marker
is an opaque `item_id` under a `namespace` (see `ProgressNamespace` in
`sfc_schemas.progress`). The service only stores membership — the frontend owns the
content model and computes aggregates.

Shares the infra postgres with the other services; keeps its own Alembic
bookkeeping in `alembic_version_progress`. JWT (access tokens from `auth`) is
validated locally with the shared `SECRET_KEY` — no network hop.

## Endpoints

- `GET /progress/{course_id}` — the user's full progress: `{ "flags": { "plan": [...], "variants": [...], ... } }`. Every namespace is always present (empty list when nothing is marked).
- `PUT /progress/{course_id}/{namespace}` — body `{ "item_id": "...", "done": true|false }`. Sets or clears one marker (idempotent). `204 No Content`.

Both require a Bearer access token; `user_id` comes from the token `sub`.

## Namespaces

`plan` · `variants` · `python` · `works` · `announcements` · `favorites`.
Add a new marker kind = add one `ProgressNamespace` member. No table, endpoint or
migration change.

## Local dev

```bash
pip install -e shared/schemas -e "services/progress[dev]"
cd services/progress && alembic upgrade head && uvicorn app.main:app --reload --port 8000
```
