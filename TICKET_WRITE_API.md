# Ticket write API: notes for the next session (not built in React yet)

Backend branch `feat/web-api` (commits c8ffa06..b408357). The code and `GET /api/web/v1/schema/` are the truth.
Every write needs `X-CSRFToken`. Base `/api/web/v1/`.

- Saved ticket (create, PATCH, status, priority, assign, deadline) = list item + `warning: string|null` (show it). No description or activity: refetch detail.
- `GET tickets/people/?product=<id>` (omit for no product) -> `{people:[{id,name,username}]}`. Use for assignees and @ suggestions, not `tickets/filters/`.
- `POST tickets/` 201: title (required, max 500), description, type, priority, product|null, assignees[], deadline|null.
- `PATCH tickets/<id>/`: changes only. `status` and `product` are refused. PATCH assignees does not change status.
- `POST tickets/<id>/status/ {status}` (400 `invalid_status`). Any status to any status. `priority/ {priority}`.
- `assign/ {assignees}` = full new list; open<->assigned changes automatically. Allowed: people list plus current assignees.
- `deadline/ {deadline|null}`; no offset means India time; years 1970-9000.
- `follow/ {following}` (sets, not toggles) -> `{following, watcher_count}`.
- `comments/ {body}` 201 comment; trimmed, empty is 400. Oldest first, 100 a page, so a new one is on the last page. No edit/delete.
- `DELETE tickets/<id>/` 204; button only when detail `can_delete` (new field); 403 `forbidden`.
- `POST tickets/bulk-delete/ {ids}` (1-100) -> `{deleted}`; show "Deleted X of Y".
- `activity.event_type` is a free string: show unknown types normally.
- Errors as before; 429 on writes at 120/min. Never auto-retry create or comment (the existing one-time `csrf_failed` retry is safe: the request was rejected).
- Anyone who can open a ticket (viewers too) can change it. Only delete is restricted.

Suggested order: board moves (befui `kanban` + `motion-hooks`, latest from ../befui; no saved order within a column, plus a "Move to" menu),
then status/priority/assignees/deadline/follow on detail, comments (befui `mention-input`), create/edit, delete.
Test writes on a temporary copy of the database with Discord webhooks blanked: writes send notifications.
