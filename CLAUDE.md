# CLAUDE.md

React frontend for the team CRM. Replaces the Django pages one module at a time.

@AGENTS.md

## Backend
Lives at `../product-quality-platform` (Django). **Read it, do not edit it from this project.**
- Read `crm_api.md` (the plan), its `CLAUDE.md` and `design-system.md` (roles, product access, ticket keys like AUM-014, the look).
- `crm_api.md` is a plan; the code is the truth. Check `core/urls.py` and the app URL files for what exists under `/api/web/v1/`.
- The user runs it: `venv/bin/python manage.py runserver 8010`.

## Rules
- **Real API only.** No mock server, no fake data in the app (tests may stub `fetch`). This overrides the befui rule in AGENTS.md about seeding demo data.
- Endpoint missing? **Stop on that screen** and add a request to `API_REQUESTS.md` (method, path, send, get back, why). Never invent a response shape.
- Stack: Vite, React, strict TypeScript, Tailwind, React Router, TanStack Query, React Hook Form + Zod, Vitest + Testing Library.
- UI: befui first (`npx github:RandomKid24/befui add <name>`). No second UI library.
- One API layer in `src/api/`. No `fetch` in components.
- Session cookie, `credentials: 'include'`, `X-CSRFToken` read fresh from the cookie on POST/PATCH/DELETE (done in `src/api/client.ts`). The proxy keeps `changeOrigin: false`.
- Never put tokens or passwords in localStorage (only the theme choice goes there). 401 goes to login, 403 to "No access". Show the server's `message`.
- Design: theme tokens only (`src/index.css`: light values from the CRM, dark from befui because the CRM has none). No yellow or amber. 4px spacing. Light and dark. Works at 360, 768, 1440px and with the keyboard.
- Every list has loading, empty and error states. Plain words, sentence case. Dates like `14 Oct 2026`. Money is a string: no float maths. Day boundaries are Asia/Kolkata.
- Every text button starts with an icon. Icon-only buttons have an `aria-label`.
- Production: same parent domain (`app.example.com` and `api.example.com`). Not set up yet: the client calls the relative path `/api/web/v1`.
- Small commits. Run `npm run check` before saying done, say what was not checked, and check screens in a browser including mobile and dark mode.
- Sign-in lives in `src/api/session.ts`. Special cases: `403 csrf_failed` is retried once in the client (not "No access"); a `401 no_workspace` message arrives only once and is kept for the login page; never re-ask `GET session/` in a loop (signed out is limited to 20 requests a minute).
- befui files with local edits (`add --force` would undo them): `floating-shell.tsx` (router links, our top row, no search or top-bar layout), `org-switcher.tsx` ("Company" wording), `label.tsx` (errors tied to inputs), `user-menu.tsx` (touch size), `avatar.tsx` (no amber tint), `motion-hooks.tsx` (an unused variable removed for our type check), `login-pass.tsx` (email or username, React Hook Form + Zod, no "keep me signed in" or "forgot password" because the API has neither), `mention-input.tsx` (accessible name), `alert-dialog.tsx` (focus goes back to the button that opened it), `checkbox.tsx` (outline you can see on a see-through panel), `area-chart.tsx` (as wide as its box, fewer date labels on a phone), `charts.tsx` (Sparkline starts at zero; BarChart shows every non-zero value, so touch screens can read it), `copy-button.tsx` (`onFail`, for when the clipboard is missing or refused), `toast.tsx` (not printed), `bar-list.tsx` (unused import removed).
- Layout: befui's floating shell (the user's choice). Page content goes on its `glass` panels; board cards and form fields stay solid. There is no Cmd+K "jump to page" yet: add it from befui when there is more than one section.
- Before building UI: load the UI skills and check befui for a ready design.
- `npx github:RandomKid24/befui` can use an old cached copy. Compare what it adds with the latest befui (local repo `../befui`, `public/r/<name>.json`); new components may also need CSS from befui's `src/index.css`.
- Tickets: `src/api/tickets.ts` (write API notes in `TICKET_WRITE_API.md`). `GET tickets/<id>/` **marks the ticket as read**, so never prefetch or preload it. List settings live in the page address under the server's names; `overdue` is on for any value, so remove it to turn it off.
- Every saved ticket can carry a `warning`: show it (`src/tickets/notices.ts`). Assignees and @ suggestions come from `tickets/people/`, not the filter list. After deleting, leave the page before dropping its cached data, so it is not asked for again.
- Descriptions and comments are plain text: use `src/tickets/PlainText.tsx`, never HTML. Links only in descriptions, mentions only in comments.
- Errors (`src/api/errors.ts`): `GET errors/<id>/` **marks the error as read**, so never prefetch it. `convert-to-ticket/` makes a new ticket on every call: no retry (only the client's one `csrf_failed` retry, where the server ran nothing), button off while it runs, and the second click of a double click is ignored. Resolve and ignore use their own endpoints, never `status/`. Delete is for owners and admins. Stack traces and page addresses are plain text, never HTML or links.
- To-dos (`src/api/todos.ts`, card on `/home`): keep the server's order. `done/` sets the state. Ticking opens a time box (`suggested_time`) and sends nothing until "Mark done"; the text goes to the server as typed. Do not use befui's `DurationInput`: it reads a bare `1.5` as minutes, the server as hours. Home has only this card so far, and `/` still goes to tickets.
- Profile (`/profile`, from the account menu; `src/api/profile.ts`): PATCH only changed fields; the username is read only; a switch shows the asked-for state only while saving, so a failure puts it back; ask before signing an app out. Server field errors go through `src/lib/formErrors.ts`.
- When a confirmed action removes its row, keep the `AlertDialog` outside the row.
- Cost estimates (`src/api/costing.ts`; `/costing`): owners and admins, and they hold salaries. Every costing query has `gcTime: 0`; never persist or log this data. No money maths in the browser: the preview is `costing/calc/` 500ms after typing stops, one query per input so an old reply cannot win. PATCH only what changed, and a row list whole. The client quote (`/costing/:id/quote`) sits outside the app shell, uses only `quote/`, and always looks like paper (`light` class); see `API_REQUESTS.md` item 13.
- Team (`src/api/team.ts`; `/team`): `team/<id>/` takes the membership `id`; ticket assignees use `user_id`. Buttons follow `can_manage`, `can_edit` and `can_remove`, never the role. Adding sends a password: `api(..., { retry: false })`, `gcTime: 0` and `reset()` after.
- Reports (`src/api/reports.ts`; `/reports`): owners and admins. Rows are ready-to-show text; never reformat or add them up. Show only the filters in `filters`. Downloads are plain links (`downloadUrl`), never fetched. A date box passes on only whole dates.
- Products (`src/api/products.ts`; `/products`) are read only: no create or edit. `stage` has no label yet (`API_REQUESTS.md` item 14), so it is not shown.
- Home (`src/api/home.ts`, `src/home/`): company cards only when `admin` is not null; no punch or approve buttons (no API). The to-do card works even if `home/` fails; to-do changes also reload `home/`.
- Search and notifications (`src/api/inbox.ts`, `src/search/`, `src/notifications/`). The server's `url` fields are old website paths: translate with `src/lib/appPath.ts`, and add a screen's path there when you build it (add its search kind to `src/search/resultPath.ts` too). null means no link. Search group `kind` can repeat. A read that changes notifications uses `useThenRefreshBell`. The bell asks once a minute (no live socket yet). Sidebar unread counts have no API, so none are shown.
- Leads (`src/api/leads.ts`; `/leads`, `/leads/website`): owners and admins. Menu links with `managers: true` show only to them; the server still answers 403. A card moves only after the server accepts it, so cancel and failure need no undo; every move goes through `MoveDialog` (reason; amount for `quote_sent` and `won`). `webhook_url` is secret: only on the submissions screen, its query has `gcTime: 0`, never log or store it. Money is text: show it with `formatMoney`, never `Number()`. There is no lead edit. When a notification count exists, refresh it after the board and submissions reads.
- `src/components/MoveMenu.tsx` (tickets and leads) and `CopyField.tsx` are shared.
- Automation rules (`src/api/rules.ts`, `/automation`): product and assignee choices load every page (`src/api/pages.ts`); "All products" is for owners and admins; assignees are `user_id`; the switch sends the wanted state and goes back if it fails; PATCH only what changed. `src/rules/words.ts` says what the backend job really does (`API_REQUESTS.md` item 12): re-check it before changing the wording. Forms use `src/components/SelectField.tsx`.
- Surveys (`src/api/surveys.ts`; `/surveys`, `/customer-success`): the share link is only ever the server's `public_url` (null unless active); never build it, and build no public answer page (see `API_REQUESTS.md` item 11 for the proxy). No survey edit. Answers are typed by strangers: plain text, no links.
- Lists share `src/components/FilterBar.tsx`, `src/components/list.tsx` and `src/lib/useListFilters.ts`.
- The shell scrolls an inner panel, so `AppShell` sends each new path to the top.
- Board (`/tickets/board`, `src/pages/Board.tsx`): the list API asked once per status. Cards move by dragging (befui's `useDragLift`, not its `Kanban`: that needs the whole card to be draggable markup of its own, counts only visible cards and reorders within a column, which the server cannot save) or by the "Move to" menu. `useMoveTicket` moves the card at once and puts it back on failure.
- Never test writes against the user's database: they send notifications and Discord messages. Use a copy with `discord_webhook_url` blanked and a second backend port (`API_PROXY_TARGET`).
