# PQ Platform: web app

The React front end for a team CRM and product quality platform: tickets, errors, products, projects and the daily work of the people behind them. It is replacing the pages of the original Django site one module at a time.

It is a front end only. It needs the Django backend, which lives in a separate repository, and it has no mock server or demo data: every screen shows what the real API returns.

## What it covers

| Area | Screens |
| --- | --- |
| Home | Your day at a glance, to-dos, and company figures for owners and admins |
| Quality | Tickets (list and board), errors, products, releases, API keys, dashboards, API help |
| Projects and sales | Project board, leads, website enquiries, cost estimates with a printable client quote |
| Feedback and automation | Surveys, customer success summary, automation rules |
| People | Team, attendance, timesheets, leave, daily status reports (DSR) |
| Money | Payroll, payslips, holidays, expenses |
| System | Search, notifications, audit log, reports with CSV and Excel downloads, servers, email settings, profile |

What a person sees follows the permissions the server sends. The app never decides by role name, and the server checks every request again.

- Light and dark themes
- Layouts for phones, tablets and desktops
- Keyboard use, with loading, empty and error states on lists
- Dates and day boundaries in Asia/Kolkata

## Built with

React 19, TypeScript (strict), Vite, Tailwind CSS 4, React Router, TanStack Query, React Hook Form with Zod, [befui](https://github.com/RandomKid24/befui) components on Radix, and Vitest with Testing Library. Linting is by oxlint.

## Getting started

You need a recent version of Node.js (developed on Node 26) and the backend, with its web API (`/api/web/v1/`).

```bash
# 1. In the backend folder, start Django on port 8010
venv/bin/python manage.py runserver 8010

# 2. In this folder
npm install
npm run dev
```

Open <http://localhost:5173> and sign in with your normal login. Use `localhost`, not `127.0.0.1`: the dev server listens on `localhost` only. The port is fixed.

### Backend at another address

Copy `.env.example` to `.env` and set `API_PROXY_TARGET`.

| Variable | Default | Used for |
| --- | --- | --- |
| `API_PROXY_TARGET` | `http://localhost:8010` | Where the dev server sends `/api` |

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run check` | Type check, lint and tests |
| `npm test` | Tests only |
| `npm run build` | Production build in `dist/` |
| `npm run preview` | Serve the production build |

## How it is laid out

```
src/
  api/          one typed API layer; components never call fetch
  app/          routes, route guards and screen tests
  layout/       the app shell: menu, top bar, account menu
  pages/        one file for each screen
  components/   shared pieces; befui components are in components/ui
  <area>/       parts that belong to one area (tickets, leave, payroll, ...)
  lib/          formatting, form errors, list filters
  test/         test setup and helpers
```

## Rules the code follows

- **Sessions, not tokens.** The app signs in with a session cookie and sends the CSRF token on every write. Tokens and passwords are never put in `localStorage`; only the theme choice is.
- **Private data is not cached.** Salaries, cost estimates and app user data are dropped from memory as soon as they are off screen. A new API key is shown once.
- **Server text stays text.** Descriptions, comments and stack traces are never rendered as HTML.
- **Money is a string.** The browser does no money maths.
- **Writes are careful.** Actions that create or rotate something are not retried.

The full list is in [CLAUDE.md](CLAUDE.md).

## Testing safely

Unit and screen tests stub `fetch`, so they need no backend.

Do not try writes against a database you care about: they can send notifications and Discord messages. Use a copy with webhooks, push subscriptions and email settings removed, run a second backend on another port, and point a second dev server at it with `API_PROXY_TARGET`.

## Deploying

The app calls the relative path `/api/web/v1`, and the current setup relies on the dev server's proxy. **A production deployment is not set up yet.** The plan is to serve the app and the API under one parent domain. The proxy rules in `vite.config.ts` show every path that has to reach Django, including the `/ws/presence/` socket and the public survey page.

## More documents

| File | About |
| --- | --- |
| [DESIGN.md](DESIGN.md) | Type, layout, cards and states |
| [CLAUDE.md](CLAUDE.md) | Working rules and notes on each module |
| [AGENTS.md](AGENTS.md) | How to use befui components |
| [API_REQUESTS.md](API_REQUESTS.md) | What the app still needs from the backend |
| [TICKET_WRITE_API.md](TICKET_WRITE_API.md) | Notes on the ticket write API |
