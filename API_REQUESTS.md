# API requests for the backend

None of these exist yet: there are no `/api/web/v1/` routes (checked 26 Nov 2026).
The response shapes below are **requests**, based on `crm_api.md` and the current models. The backend may change them.
The frontend writes types only after an endpoint exists, from what it really returns (ideally the OpenAPI schema).

## Rules for all of them

As in `crm_api.md`: base `/api/web/v1/`, JSON, snake_case, session cookie, errors `{"code", "message", "fields"?}`,
ISO 8601 dates with offset.

Things in the current code that need care:

1. **Signed out must be 401.** DRF's `SessionAuthentication` answers 403 when signed out. The frontend sends 401 to login and 403 to "No access", so this needs a fix (for example, an authentication class with `authenticate_header`).
2. **The CSRF cookie must exist before login.** `GET /session/` should set `csrftoken` even when it answers 401 (`ensure_csrf_cookie`).
3. **Login must check CSRF.** DRF only enforces it for signed-in requests, so add `csrf_protect` to login.
4. **No redirects or HTML under `/api/`.** `CurrentCompanyMiddleware` redirects a removed team member to the HTML login page. For the API it should answer 401 with JSON.
5. **JSON 404 and 500** under `/api/web/v1/`.

## 1. GET /session/
- **Why:** route protection, current user, company switcher.
- **Send:** nothing.
- **Get back:** 200
  ```json
  {
    "user": {"id": 1, "name": "Full name or username", "email": "a@b.c"},
    "company": {"id": 1, "name": "Company", "role": "owner"},
    "companies": [{"id": 1, "name": "Company", "role": "owner"}]
  }
  ```
  `role`: owner, admin, developer, support or viewer. Say what `company` is for a signed-in staff user with no membership (`null`?).
  Signed out: 401. Feature flags (in `crm_api.md`) are not needed yet.

## 2. POST /session/login/
- **Why:** sign in.
- **Send:** `{"username": "email or username", "password": "..."}` with `X-CSRFToken`.
- **Get back:** 200 with the same body as `GET /session/`, and a session cookie.
  Wrong details: 400 `invalid_credentials` (one message for unknown user and wrong password, as today).
  Throttled: 429 with the current blocked message. No workspace: an error with `NO_WORKSPACE_MESSAGE`.
  Please do not use 401 or 403 for a failed login.

## 3. POST /session/logout/
- **Why:** sign out.
- **Send:** empty body with `X-CSRFToken`.
- **Get back:** 204.

## 4. POST /session/company/
- **Why:** company switcher.
- **Send:** `{"company_id": 2}`.
- **Get back:** 200 with the same body as `GET /session/`. A company the user is not in: 404.

## 5. GET /tickets/
- **Why:** ticket list with filters, search, sort and pages kept in the URL.
- **Send (all optional):** `q`, `status`, `priority`, `type`, `product` (id), `assigned` (`me`, `unassigned` or a user id), `overdue=1`, `sort` (`created`, `updated`, `priority`, `status`, `title`, each with `-`; default `-created`), `page`, `per_page` (10, 20, 50, 100; default 20).
- **Get back:**
  ```json
  {
    "results": [{
      "id": 14, "key": "AUM-014", "title": "...",
      "type": "bug", "status": "open", "priority": "high",
      "product": {"id": 3, "name": "..."},
      "assignees": [{"id": 1, "name": "..."}],
      "deadline": null, "is_overdue": false,
      "created_at": "2026-10-14T10:00:00+05:30", "updated_at": "..."
    }],
    "count": 15, "open_count": 9, "page": 1, "pages": 1
  }
  ```
  `product` may be `null` (the key is then `#<id>`). Only `accessible_tickets`. `open_count` follows the current filters, as the HTML header does.
- **Please decide:**
  - `crm_api.md` says `assignee` and `?ordering=-created_at`, but also "named as the HTML filters are today". The code uses `assigned` and `sort`, and has `type` and `overdue`. This request follows the code.
  - Search only matches the title today. Should `q` also match the ticket key, such as `AUM-014`?
  - Sorting by `priority` or `status` is alphabetical today (critical, high, low, medium). Please sort by rank.
  - Add a tie-breaker (such as `-id`) so pages stay stable.

## 6. Filter options
- **Why:** the filter menus need labels and choices without hardcoding them.
- **Send:** `GET /meta/`, then `GET /tickets/filters/` (new, not in `crm_api.md`).
- **Get back:**
  - `/meta/`: `{"ticket_statuses": [{"value": "open", "label": "Open"}], "ticket_priorities": [...], "ticket_types": [...], "roles": [...]}`
  - `/tickets/filters/`: `{"products": [{"id": 3, "name": "..."}], "assignees": [{"id": 1, "name": "..."}]}`, limited to what the person may see.

## 7. GET /tickets/<id>/
- **Why:** read-only ticket detail.
- **Send:** nothing.
- **Get back:** a list item plus `description`, `source`, `created_by` (or `null`), `former_assignees` (text), `watcher_count`, `following`, `linked_error_group` (`{"id"}` or `null`), `milestone` (`{"id", "name"}` or `null`) and
  `activity`: `[{"id", "event_type", "title", "description", "actor": {"id", "name"} | null, "created_at"}]` (oldest first; the HTML page shows the first 100 and leaves out comment events).
  Not accessible or another company: 404.
- **Note:** the HTML page marks the ticket as read when opened. Say whether the API does the same.

## 8. GET /tickets/<id>/comments/
- **Why:** comments on the detail page.
- **Send:** nothing (say if you want it paged).
- **Get back:** the standard list shape, oldest first: `{"id", "author": {"id", "name"} | null, "body", "mentions": [{"id", "name"}], "created_at"}`.
  Please say what format `body` and `description` are in (plain text or Markdown).

## Suggested order
1 to 4 first (they unblock sign-in), then 5 and 6, then 7 and 8.
