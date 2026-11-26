# PQ Platform frontend

## Run
1. Backend, in `../product-quality-platform`: `venv/bin/python manage.py runserver 8010`
2. Here: `npm install`, then `npm run dev`
3. Open http://localhost:5173 (use `localhost`, not `127.0.0.1`).

To use another backend address, copy `.env.example` to `.env` and change `API_PROXY_TARGET`.

## Check
`npm run check` runs typecheck, lint and tests. `npm run build` makes the production build.

## Status
The backend has no `/api/web/v1/` yet, so nobody can sign in and there is no ticket data. What is needed: [API_REQUESTS.md](API_REQUESTS.md).

To see the app layout meanwhile (development only, not in the build): http://localhost:5173/preview.html
