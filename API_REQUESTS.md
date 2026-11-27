# API requests for the backend

**Built:** requests 1 to 4 (sign-in), on backend branch `feat/web-api`. Their real shapes: `GET /api/web/v1/schema/` and `src/api/session.ts`.
**Still needed:** nothing right now. The response shapes below were requests, based on `crm_api.md` and the models at the time.
The backend may change them. The frontend writes types only after an endpoint exists, from what it really returns.

## Rules for all of them

As in `crm_api.md` and as built for sign-in: base `/api/web/v1/`, JSON, snake_case, session cookie,
errors `{"code", "message", "fields"?}`, 401 when signed out, no redirects or HTML, ISO 8601 dates with offset.

**Requests 5 to 8 are built** (backend branch `feat/web-api`) and the ticket screens use them. The code and `GET /api/web/v1/schema/` are the truth where the text below differs: comments are paged (100 a page), each mention also has `username`, and ticket endpoints can answer `403 no_company`.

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
5 and 6, then 7 and 8.

## 9. POST /tickets/<id>/status/ (needed to move cards on the board)
**Built** and used by the board. See `TICKET_WRITE_API.md` for the rest of the write API.
- **Send:** `{"status": "testing"}` (a value from `GET meta/`), session cookie and `X-CSRFToken`.
- **Get back (proposal):** `200` with the updated ticket in the list item shape, plus `"warning": string | null` (the current page warns when time still needs logging).
- **Errors:** the usual shape. `400` for a status that is not allowed, with a plain `message` to show; `404` for no access.
- **Why:** to move a card by drag and drop, keyboard or a "Move to" menu. It must do everything the current status change does (`TicketStatusView`): `transition_to` (DSR auto-log), Discord, watcher notifications, activity log. Move that into one function both use.
- **Please also say:** may any role with access to the product change status (viewers too)? The current page does not check the role.

## 10. Fixed (backend 26bc015, 26 Nov 2026): ticking a to-do again could change a past day's DSR
Ticking again now adds a row on today's DSR, and earlier days are never changed or removed. Rows overwritten before the fix are not repaired. The original report follows.

- **Seen:** finish a to-do, wait until a later day, then `POST /todos/<id>/done/` with `{"done": false}` and again with `{"done": true, "hours": "2h"}`.
- **Happens:** reopening keeps the old day's DSR row (correct), but ticking again changes that old row's hours. Nothing is added to today.
- **Expected:** a new row on today's DSR, as `crm_api.md` says; past days stay as they were.
- **Where:** `apps/dashboards/todos.py`, `sync_dsr`: the lookup for existing rows does not filter on today's date. Checked on a copy of the database by moving the row back one day.

## 11. Before going live: the survey share link must reach Django
Not a missing endpoint. `public_url` is built from the address the API was asked on. In development that is the React app, so `vite.config.ts` passes `/feedback/respond/` and Django's hashed files (`/assets/name.0123456789.css`) through to the backend.
- **Same address for both in production:** the web server must send those same two kinds of path to Django.
- **The website lead form** posts to `webhook_url` (`/api/v1/leads/<token>/`), built the same way. `/api/v1/` must reach Django too (the dev proxy's `/api` covers it). In development the address shown is the React app's and only works on your machine.
- **Separate API address** (`api.example.com`): the link uses the API address and works, as long as the proxy there passes the right host and `X-Forwarded-Proto` (the settings already read it).

## 12. Backend: two rule options do not do what their names say
Seen by reading `apps/automation/management/commands/evaluate_rules.py` (backend 26bc015). Nothing is missing from the API; the screens say this plainly until it changes.
- **"New Error Group" never fires.** The job only loads `error_threshold` rules.
- **"Notify Only" notifies nobody.** The job writes a log row and sends no notification.
- **Also worth knowing:** a threshold rule only looks at errors *first seen* inside its time window, so an old error that starts happening again does not fire it.
- **Naming:** the list sort key `fired` means most fired first, and `-fired` means least.

## 13. GET costing/<id>/quote/ is missing parts of the website's quote
The website's quote page (`templates/costing/quote.html`) shows more than the API gives. The React quote may only use `quote/`, so it leaves these out rather than inventing or copying them.
- **Estimated timeline** (the "days told to the client"), for example `"timeline_days": 60`.
- **Who the quote is from** (the company or brand name and its tagline).
- **Quote validity** ("14 days") and the **two commercial notes**. These are fixed text on the website; sending them keeps one copy.

## 14. Product stage has no label (labels fixed in backend 1.99.0)
`meta/` now has `project_stages`, and the product page shows the label.
- Still open: `ProductRow.icon` and `ProductDetail.icon` are names from the website's icon set. React lets owners and admins pick one by name (`meta/` `product_icons`), but shows one standard icon.

## 15. DSR: an unreadable time gets a confusing message
`POST dsr/` with `hours: "abc"` answers `“abc” value must be a decimal number.` The website's time parser has a clearer one (`Use a time like 1h 30m, 45m or 1.5`). React shows the server's message as it is.

## 16. Leave types: colour and icon have no choices
`leave/policies/` accepts `color` and `icon`, but neither the schema nor `meta/` lists the allowed values. React cannot offer them, so it never sends them (editing keeps what is there).
- Add `leave_colors` and `leave_icons` (value and label) to `meta/`, if they should be editable here.

## 17. DSR for a colleague: their product list is missing
Owners and admins can add to a colleague's sheet, but the server accepts only products **that person** can open, and no endpoint lists them. React offers your own products; a refused one shows the server's field error.
- For example `GET dsr/products/?user_id=`, or `products[]` on the day sheet.

## 18. Payroll salaries: the "latest" rate may not be the current one
`GET payroll/profiles/` sends `profile` as the latest rate even when it starts in the future (after adding a raise dated 1 Jan 2027, it is the 2027 rate today). `estimate` belongs to the running cycle and has no `currency`.
- Send the rate in force now (for example `current_profile`) and `estimate.currency`.
- Until then React says "starting <date>" for a future rate, and shows the estimate in that row's latest currency, which would be wrong if a future raise changed currency.

## 19. Payslip explanation: late events are untyped and dated differently
- The schema has `calc.events` as plain objects. React reads `date, day_label, check_in, shift_start, rule, late_minutes, band, amount, currency, reason`, as seen from the server, with each one optional. Please type them.
- `reason` writes the date as `2026-10-02`. React builds its line from `check_in`, `shift_start` and `late_minutes` instead, and shows `reason` only when those are missing.

## 20. App users: a permanent delete leaves no record of who did it
`POST app-users/<id>/purge/` goes through `staff.act`, which returns right after `user.delete()`, before `log_event`. Revoke, restore, sign out and delete each add an event; purge adds none (checked on a copy of the database). The website shares the code.
- Record who purged whom and when, somewhere that outlives the user row.

## 21. Product dashboard: `uptime_percentage` is not uptime
`dashboards/product/<id>/` works it out as (error occurrences minus the number of critical error groups) divided by occurrences. Nothing measures whether the product was up, so React does not show it.
- Remove it, or rename it and say what it should mean.

## 22. Push notifications link to the old website
The push payload's `url` is `/notifications/<id>/open/`. The React service worker cannot mark that one read from there, so a click opens the notification list.
- Send the notification's own target (as `notifications/` does in `url`) and its id.

## 23. Project board: cards do not say who may move them
`projects/` rows have no `can_work`, so every card offers "Move to". React asks `products/<id>/lifecycle/` when a move starts and tells a person who may not.
- Add `can_work` to each row, so those cards can be shown as fixed.

## 24. Automation: no flag for "All products"
Only owners and admins may save a rule that covers every product, and `session/` has no flag for exactly that. React uses `manage_products`.
- Add one (for example `manage_global_rules`), or confirm that `manage_products` will always mean the same people.

## 25. Automation: recent activity is not filtered by product
`automation/rules/?product=<id>` filters the rules but `recent_logs` still covers every product, so the product tab hides it.
- Filter `recent_logs` by the same product.

## Role check against backend 1.100.0 (27 Nov 2026)
Every screen was opened as owner, admin, developer, viewer and support, on a copy of the database. No menu link led to a refused or broken screen. No screen was found that needs an endpoint the API does not have; items 23 to 25 are the gaps found. Not covered: screens for records the copy did not hold, product screens for the viewer (no product on the copy), and what a project lead or leave approver sees. Answering a survey stays on the website's public page.
