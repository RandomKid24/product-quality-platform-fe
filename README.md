# PQ Platform frontend

## Run
1. Backend, in `../product-quality-platform`: `venv/bin/python manage.py runserver 8010`
2. Here: `npm install`, then `npm run dev`
3. Open http://localhost:5173 (use `localhost`, not `127.0.0.1`).

To use another backend address, copy `.env.example` to `.env` and change `API_PROXY_TARGET`.

## Check
`npm run check` runs typecheck, lint and tests. `npm run build` makes the production build.

## Status
Sign-in, sign-out and company switching work. They need the backend's `feat/web-api` branch (or later); sign in with your normal login.
Tickets can be listed, created, changed, commented on and deleted, and moved on the board. They need the backend with the ticket write API (restart `runserver` after updating it). Errors can be listed, opened, resolved, ignored, turned into a ticket and deleted; they need the backend with the errors API. Owners and admins have leads (a board, lead pages and website submissions) and cost estimates with a printable client quote. There is a team area (add, edit and remove people) and, for owners and admins, reports with CSV and Excel downloads. Automation rules can be listed, made, edited, switched on and off and deleted. Surveys can be listed, made, switched between draft, active and closed, shared and deleted, with a customer success summary. Home has your private to-do list. Your profile (in the account menu) has your details, notification switches and connected apps. Endpoints the app still needs go in [API_REQUESTS.md](API_REQUESTS.md).
