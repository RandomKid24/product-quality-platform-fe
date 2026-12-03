<p align="center">
  <img src="docs/hero.svg" width="100%" alt="PQ Platform: tickets, errors, projects and the team's day, in one place">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-149ECA?style=for-the-badge&logo=react&logoColor=white" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-strict-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="Strict TypeScript">
  <img src="https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 8">
  <img src="https://img.shields.io/badge/Tailwind-4-0891B2?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4">
  <img src="https://img.shields.io/badge/UI-befui-111827?style=for-the-badge" alt="befui components">
</p>

<p align="center">
  <a href="#-what-it-covers">What it covers</a> ·
  <a href="#-quick-start">Quick start</a> ·
  <a href="#-how-it-fits-together">How it fits together</a> ·
  <a href="#-rules-the-code-follows">Rules</a> ·
  <a href="#-deploying">Deploying</a> ·
  <a href="#-more-documents">Documents</a>
</p>

---

**The React front end for a team CRM and product quality platform:** tickets, errors, products, projects and the daily work of the people behind them. It is replacing the pages of the original Django site one module at a time.

> [!IMPORTANT]
> This is the front end only. It needs the Django backend, which lives in a separate repository. There is no mock server or demo data: every screen shows what the real API returns.

## 🔁 From error to fixed

<p align="center">
  <img src="docs/flow.svg" width="100%" alt="An error comes in, is made into a ticket, is fixed and is resolved">
</p>

<sub>An illustration of the idea, not a screenshot.</sub>

## 🧭 What it covers

| | Area | Screens |
| :-: | --- | --- |
| 🏠 | **Home** | Your day at a glance with a sky that follows the clock, to-dos, and company figures for owners and admins |
| 🐞 | **Quality** | Tickets (list and board), errors, products, releases, API keys, dashboards, API help |
| 📈 | **Projects and sales** | Project board, leads, website enquiries, cost estimates with a printable client quote |
| 💬 | **Feedback and automation** | Surveys, customer success summary, automation rules |
| 👥 | **People** | Team, attendance, timesheets, leave, daily status reports (DSR) |
| 💰 | **Money** | Payroll, payslips, holidays, expenses |
| ⚙️ | **System** | Search, notifications, audit log, reports with CSV and Excel downloads, servers, email settings, profile |

What a person sees follows the permissions the server sends. The app never decides by role name, and the server checks every request again.

<table>
  <tr>
    <td width="33%" valign="top"><h3>🌗 Light and dark</h3>Both themes, built from theme tokens.</td>
    <td width="33%" valign="top"><h3>📱 Every screen size</h3>Layouts for phones, tablets and desktops, with bigger tap areas on touch.</td>
    <td width="33%" valign="top"><h3>⌨️ Keyboard friendly</h3>Boards have a "Move to" menu, so dragging is never the only way.</td>
  </tr>
  <tr>
    <td valign="top"><h3>⏳ Honest states</h3>Lists have loading, empty and error states.</td>
    <td valign="top"><h3>🔎 Quick search</h3><kbd>Cmd</kbd> <kbd>K</kbd> to search or jump to a page.</td>
    <td valign="top"><h3>🇮🇳 One clock</h3>Dates and day boundaries are in Asia/Kolkata.</td>
  </tr>
</table>

## 🚀 Quick start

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

### Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run check` | Type check, lint and tests |
| `npm test` | Tests only |
| `npm run build` | Production build in `dist/` |
| `npm run preview` | Serve the production build |

## 🧩 How it fits together

```mermaid
flowchart TD
    U(["Browser"]) --> P["Pages<br/>React Router"]
    P --> Q["TanStack Query"]
    Q --> A["One typed API layer<br/>src/api"]
    A -- "/api, session cookie and CSRF token" --> V["Vite dev proxy"]
    P -. "presence/beat/ every 45-60 s" .-> V
    V --> D[("Django backend")]
```

**Built with** React 19, strict TypeScript, Vite, Tailwind CSS 4, React Router, TanStack Query, React Hook Form with Zod, [befui](https://github.com/RandomKid24/befui) components on Radix, and Vitest with Testing Library. Linting is by oxlint.

<details>
<summary><b>📁 Folder layout</b></summary>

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

</details>

## 🛡️ Rules the code follows

- **Sessions, not tokens.** The app signs in with a session cookie and sends the CSRF token on every write. Tokens and passwords are never put in `localStorage`; only the theme choice is.
- **Private data is not cached.** Salaries, cost estimates and app user data are dropped from memory as soon as they are off screen. A new API key is shown once.
- **Server text stays text.** Descriptions, comments and stack traces are never rendered as HTML.
- **Money is a string.** The browser does no money maths.
- **Writes are careful.** Actions that create or rotate something are not retried.

The full list is in [CLAUDE.md](CLAUDE.md).

## 🧪 Testing safely

Unit and screen tests stub `fetch`, so they need no backend.

> [!WARNING]
> Do not try writes against a database you care about: they can send notifications and Discord messages. Use a copy with webhooks, push subscriptions and email settings removed, run a second backend on another port, and point a second dev server at it with `API_PROXY_TARGET`.

## 📦 Deploying

> [!NOTE]
> The app calls the relative path `/api/web/v1`. For Vercel, `vercel.json` sends `/api`, the public survey page and its files on to the Django server, and serves the app for every other address. No front-end environment variables are needed. The backend has to include the web API and list the app's address in `CSRF_TRUSTED_ORIGINS`. **This has not been tested on a live deployment yet.**

## 📚 More documents

| File | About |
| --- | --- |
| [DESIGN.md](DESIGN.md) | Type, layout, cards and states |
| [CLAUDE.md](CLAUDE.md) | Working rules and notes on each module |
| [AGENTS.md](AGENTS.md) | How to use befui components |
| [API_REQUESTS.md](API_REQUESTS.md) | What the app still needs from the backend |
| [TICKET_WRITE_API.md](TICKET_WRITE_API.md) | Notes on the ticket write API |
| [docs/live-presence.md](docs/live-presence.md) | How Who is online and the bell work (a light timer), before and after |
| [LIVE_FEATURES.md](LIVE_FEATURES.md) | The old socket design and its server setup |

---

<p align="center"><a href="#top">⬆️ Back to the top</a></p>
